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

def sample_table_pdf() -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    x0, y0 = 50, 50
    for y in (0, 35, 70):
        page.draw_line((x0, y0 + y), (x0 + 360, y0 + y), width=1)
    for x in (0, 180, 360):
        page.draw_line((x0 + x, y0), (x0 + x, y0 + 70), width=1)
    for row_index, values in enumerate((("Day", "Subject"), ("Monday", "Mathematics"))):
        for column_index, value in enumerate(values):
            page.insert_text((x0 + 10 + column_index * 180, y0 + 22 + row_index * 35), value)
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

    def test_pdfplumber_table_fallback_preserves_rows_and_columns(self):
        response = client.post(
            "/v1/extract",
            headers={"x-one-extractor-secret": SECRET},
            json={
                "mime_type": "application/pdf",
                "data_base64": base64.b64encode(sample_table_pdf()).decode(),
            },
        )
        self.assertEqual(response.status_code, 200, response.text)
        tables = response.json()["tables"]
        self.assertTrue(tables)
        self.assertEqual(tables[0]["rows"][0], ["Day", "Subject"])
        self.assertEqual(tables[0]["rows"][1], ["Monday", "Mathematics"])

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
