import base64
import binascii
import io
import os
import re
import secrets
from typing import Any

import fitz
import pdfplumber
from fastapi import FastAPI, Header, HTTPException, Request
from pydantic import BaseModel, Field

from retrieval import hybrid_retrieve

MAX_PDF_BYTES = 12 * 1024 * 1024
MAX_PAGES = 300
MAX_VISION_PAGES = 8
MAX_VISION_BYTES = 5 * 1024 * 1024
MIN_NATIVE_TEXT_CHARS = 40

app = FastAPI(title="One PDF Extractor", docs_url=None, redoc_url=None)


class ExtractRequest(BaseModel):
    mime_type: str = Field(default="application/pdf", max_length=80)
    data_base64: str = Field(min_length=100, max_length=MAX_PDF_BYTES * 2)


class RetrieveRequest(BaseModel):
    query: str = Field(min_length=1, max_length=3000)
    documents: list[dict[str, Any]] = Field(default_factory=list, max_length=24)
    top_k: int = Field(default=8, ge=1, le=12)


def _authorized(value: str | None) -> bool:
    expected = os.environ.get("ONE_PDF_EXTRACTOR_SECRET", "")
    return bool(expected and value and secrets.compare_digest(value, expected))


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "one-pdf-extractor"}


@app.post("/v1/extract")
async def extract_pdf(
    payload: ExtractRequest,
    request: Request,
    x_one_extractor_secret: str | None = Header(default=None),
) -> dict[str, Any]:
    if not _authorized(x_one_extractor_secret):
        raise HTTPException(status_code=401, detail="Unauthorized")
    if payload.mime_type != "application/pdf":
        raise HTTPException(status_code=415, detail="Only PDF files are supported")
    try:
        raw = base64.b64decode(payload.data_base64, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(status_code=400, detail="Invalid base64 PDF data")
    if not raw.startswith(b"%PDF-"):
        raise HTTPException(status_code=415, detail="File signature is not PDF")
    if len(raw) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail="PDF exceeds the 12 MB limit")

    try:
        document = fitz.open(stream=raw, filetype="pdf")
    except Exception:
        raise HTTPException(status_code=422, detail="PDF could not be opened")
    if document.is_encrypted:
        document.close()
        raise HTTPException(status_code=422, detail="Password-protected PDFs are not supported")
    if document.page_count < 1 or document.page_count > MAX_PAGES:
        document.close()
        raise HTTPException(status_code=413, detail="PDF must contain 1 to 300 pages")

    tables: list[dict[str, Any]] = []
    table_warnings: list[str] = []
    page_results: list[dict[str, Any]] = []
    page_texts: list[str] = []
    scanned_pages: list[int] = []
    vision_pages: list[dict[str, Any]] = []
    vision_bytes = 0
    try:
        for index, page in enumerate(document):
            text = page.get_text("text", sort=True).strip()
            page_number = index + 1
            page_texts.append(text)
            images = page.get_images(full=True)
            image_count = len(images)
            page_area = max(float(page.rect.width * page.rect.height), 1.0)
            image_coverage = 0.0
            for image in images:
                for rect in page.get_image_rects(image[0]):
                    image_coverage = max(image_coverage, float(rect.width * rect.height) / page_area)
            short_text = len(re.sub(r"\s+", "", text)) < MIN_NATIVE_TEXT_CHARS
            is_scan_candidate = (short_text and image_count > 0) or image_coverage >= 0.35
            if is_scan_candidate:
                scanned_pages.append(page_number)
                if len(vision_pages) < MAX_VISION_PAGES and vision_bytes < MAX_VISION_BYTES:
                    try:
                        pixmap = page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5), alpha=False)
                        image_bytes = pixmap.tobytes("jpeg", jpg_quality=72)
                        if vision_bytes + len(image_bytes) <= MAX_VISION_BYTES:
                            vision_pages.append({
                                "page": page_number,
                                "mime_type": "image/jpeg",
                                "data_base64": base64.b64encode(image_bytes).decode("ascii"),
                            })
                            vision_bytes += len(image_bytes)
                    except Exception:
                        table_warnings.append(f"Scanned page {page_number} could not be rendered for visual extraction.")
            page_results.append({
                "page": page_number,
                "text": text,
                "image_count": image_count,
                "image_coverage": round(image_coverage, 3),
                "width": round(float(page.rect.width), 2),
                "height": round(float(page.rect.height), 2),
            })
        metadata = document.metadata or {}
    finally:
        document.close()

    try:
        with pdfplumber.open(io.BytesIO(raw)) as pdf:
            for index, page in enumerate(pdf.pages):
                try:
                    for table_index, table in enumerate(page.extract_tables() or []):
                        cleaned = [
                            [cell.strip() if isinstance(cell, str) else "" for cell in row]
                            for row in table
                        ]
                        cleaned = [row for row in cleaned if any(cell for cell in row)]
                        if cleaned:
                            tables.append({
                                "page": index + 1,
                                "table": table_index + 1,
                                "rows": cleaned,
                            })
                except Exception:
                    table_warnings.append(f"Table extraction was incomplete on page {index + 1}.")
    except Exception:
        table_warnings.append("Table fallback could not inspect this PDF.")

    text_blocks = []
    for item in page_results:
        text_blocks.append(f"[Page {item['page']}]\n{item['text']}".rstrip())
    extracted_text = "\n\n".join(block for block in text_blocks if block.strip())
    return {
        "extractor": "pymupdf",
        "table_extractor": "pdfplumber",
        "page_count": len(page_results),
        "pages": page_results,
        "extracted_text": extracted_text,
        "tables": tables,
        "scanned_pages": scanned_pages,
        "needs_vision": bool(scanned_pages),
        "vision_pages": vision_pages,
        "vision_pages_truncated": len(vision_pages) < len(scanned_pages),
        "metadata": {
            key: value for key, value in metadata.items()
            if key in {"title", "author", "subject", "keywords", "creationDate", "modDate"}
            and isinstance(value, str)
        },
        "warnings": table_warnings,
    }


@app.post("/v1/retrieve")
async def retrieve_documents(
    payload: RetrieveRequest,
    x_one_extractor_secret: str | None = Header(default=None),
) -> dict[str, Any]:
    if not _authorized(x_one_extractor_secret):
        raise HTTPException(status_code=401, detail="Unauthorized")
    api_key = os.environ.get("GEMINI_API_KEY", "")
    if not api_key:
        raise HTTPException(status_code=503, detail="Semantic retrieval is not configured")
    try:
        evidence = hybrid_retrieve(payload.query, payload.documents, api_key, payload.top_k)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception:
        # Do not log user document text, embeddings, credentials, or provider payloads.
        raise HTTPException(status_code=502, detail="Hybrid document retrieval is temporarily unavailable")
    return {"retriever": "llamaindex-hybrid", "evidence": evidence}
