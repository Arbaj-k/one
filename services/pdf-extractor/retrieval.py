from __future__ import annotations

from typing import Any
import re


def prepare_nodes(documents: list[dict[str, Any]], max_documents: int = 24, max_chars: int = 120_000):
    """Build bounded, provenance-preserving LlamaIndex nodes from user-owned extracts."""
    from llama_index.core.schema import TextNode

    nodes = []
    total = 0
    for item in documents[:max_documents]:
        if not isinstance(item, dict):
            continue
        content = str(item.get("content") or "").strip()
        source = str(item.get("source") or "").strip()[:240]
        if not content or not source:
            continue
        content = content[: min(20_000, max_chars - total)]
        if not content:
            break
        doc_id = str(item.get("document_id") or "")[:128]
        base_metadata = {"source": source}
        if doc_id:
            base_metadata["document_id"] = doc_id

        # Split page-labelled OCR into page-scoped nodes so hybrid retrieval
        # can return an exact page citation instead of losing provenance.
        page_markers = list(re.finditer(r"(?m)^\\s*\\[Page\\s+(\\d+)\\]\\s*$", content))
        if page_markers:
            segments = []
            for index, marker in enumerate(page_markers):
                end = page_markers[index + 1].start() if index + 1 < len(page_markers) else len(content)
                page_text = content[marker.end():end].strip()
                if page_text:
                    segments.append((int(marker.group(1)), page_text))
        else:
            page = item.get("page")
            segments = [(page if isinstance(page, int) and 1 <= page <= 300 else None, content)]

        for page, page_text in segments:
            # Keep nodes small enough for precise matching while retaining the
            # same page metadata when a page needs more than one retrieval chunk.
            for offset in range(0, len(page_text), 4_000):
                if total >= max_chars or len(nodes) >= 240:
                    break
                chunk = page_text[offset:offset + min(4_000, max_chars - total)]
                if not chunk:
                    break
                metadata = dict(base_metadata)
                if isinstance(page, int) and 1 <= page <= 300:
                    metadata["page"] = page
                nodes.append(TextNode(text=chunk, metadata=metadata))
                total += len(chunk)
            if total >= max_chars or len(nodes) >= 240:
                break
        if total >= max_chars or len(nodes) >= 240:
            break
    return nodes


def hybrid_retrieve(query: str, documents: list[dict[str, Any]], api_key: str, top_k: int = 8) -> list[dict[str, Any]]:
    """Request-scoped LlamaIndex semantic + BM25 retrieval with reciprocal-rank fusion."""
    question = str(query or "").strip()[:3000]
    if not question:
        raise ValueError("A non-empty query is required.")
    if not api_key:
        raise RuntimeError("Gemini embedding configuration is unavailable.")

    nodes = prepare_nodes(documents)
    if not nodes:
        return []

    from llama_index.core import VectorStoreIndex
    from llama_index.core.retrievers import QueryFusionRetriever
    from llama_index.embeddings.google_genai import GoogleGenAIEmbedding
    from llama_index.retrievers.bm25 import BM25Retriever

    embedding = GoogleGenAIEmbedding(model_name="gemini-embedding-001", api_key=api_key)
    vector_index = VectorStoreIndex(nodes, embed_model=embedding)
    vector_retriever = vector_index.as_retriever(similarity_top_k=top_k)
    keyword_retriever = BM25Retriever.from_defaults(nodes=nodes, similarity_top_k=top_k)
    hybrid = QueryFusionRetriever(
        retrievers=[vector_retriever, keyword_retriever],
        similarity_top_k=top_k,
        num_queries=1,
        mode="reciprocal_rerank",
        use_async=False,
    )

    results = []
    for item in hybrid.retrieve(question)[:top_k]:
        node = item.node
        metadata = node.metadata or {}
        results.append({
            "text": node.get_content()[:6000],
            "source": str(metadata.get("source") or "")[:240],
            "page": metadata.get("page") if isinstance(metadata.get("page"), int) else None,
            "score": round(float(item.score or 0), 6),
        })
    return results
