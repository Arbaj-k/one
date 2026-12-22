import base64
import os
import unittest

import fitz
from fastapi.testclient import TestClient

from main import app

SECRET = "test-only-secret"
os.environ["ONE_PDF_EXTRACTOR_SECRET"] = SECRET
client = TestClient(app)


def sample_pdf() -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), "ONE PDF extraction test: Semester timetable and examination notice.")
    page.insert_text((72, 100), "Monday 09:00 Mathematics Room AEC 101")
    data = doc.tobytes()
    doc.close()
    return data


class ExtractorTests(unittest.TestCase):
    def test_requires_internal_secret(self):
        response = client.post("/v1/extract", json={
            "mime_type": "application/pdf",
            "data_base64": base64.b64encode(sample_pdf()).decode(),
        })
        self.assertEqual(response.status_code, 401)

    def test_extracts_native_pdf_text_and_page_numbers(self):
        response = client.post(
            "/v1/extract",
            headers={"x-one-extractor-secret": SECRET},
            json={
                "mime_type": "application/pdf",
                "data_base64": base64.b64encode(sample_pdf()).decode(),
            },
        )
        self.assertEqual(response.status_code, 200, response.text)
        result = response.json()
        self.assertEqual(result["page_count"], 1)
        self.assertIn("[Page 1]", result["extracted_text"])
        self.assertIn("Mathematics", result["extracted_text"])
        self.assertFalse(result["needs_vision"])

    def test_rejects_non_pdf_payload(self):
        response = client.post(
            "/v1/extract",
            headers={"x-one-extractor-secret": SECRET},
            json={
                "mime_type": "application/pdf",
                "data_base64": base64.b64encode(b"not a pdf but long enough " * 8).decode(),
            },
        )
        self.assertEqual(response.status_code, 415)


if __name__ == "__main__":
    unittest.main()
