# One PDF extraction service

A private Python service used by One's authenticated `document-json` Edge Function.

- PyMuPDF (`fitz`) extracts native text and page boundaries.
- pdfplumber provides a table extraction fallback.
- The service marks low-text pages as scan candidates. It does not perform OCR.
- Gemini Vision remains the fallback for scanned pages or pages whose visual layout needs verification.

## Run locally

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
export ONE_PDF_EXTRACTOR_SECRET='use-a-long-random-secret'
uvicorn main:app --host 127.0.0.1 --port 8080
```

The service exposes `GET /health` and `POST /v1/extract`. The extract endpoint requires the `x-one-extractor-secret` header and accepts JSON containing `mime_type` and `data_base64`.

## Deployment and security

Deploy this directory as a private HTTPS container service. Do not expose the extractor secret in browser code or public configuration. Configure these Supabase Edge Function secrets only after the service is deployed:

- `ONE_PDF_EXTRACTOR_URL`: private service base URL, without a trailing slash.
- `ONE_PDF_EXTRACTOR_SECRET`: same random secret configured on the Python service.

The Edge Function should call `/v1/extract` only after authenticating the user and confirming the original PDF belongs to that user. Keep the service private, enforce HTTPS, and retain request-size and page-count limits. Do not log document contents or base64 payloads.

## Tests

```bash
pip install -r requirements.txt
pip install httpx
python -m unittest -v
```

No PDF content is sent to Gemini Vision when native text extraction succeeds and the PDF has no scan-candidate pages. Scanned PDFs still use the existing Gemini Vision path.
