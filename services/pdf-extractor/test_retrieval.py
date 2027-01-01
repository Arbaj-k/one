import base64
import io
import os
import unittest

import fitz
from PIL import Image

from main import ExtractRequest, extract_pdf
from retrieval import prepare_nodes


class ScannedPageRenderingTests(unittest.IsolatedAsyncioTestCase):
    async def test_only_scanned_pages_are_rendered_for_vision(self):
        image_buffer = io.BytesIO()
        Image.new("RGB", (800, 1000), "white").save(image_buffer, format="PNG")
        document = fitz.open()
        page = document.new_page(width=595, height=842)
        page.insert_image(page.rect, stream=image_buffer.getvalue())
        raw_pdf = document.tobytes()
        document.close()

        previous = os.environ.get("ONE_PDF_EXTRACTOR_SECRET")
        os.environ["ONE_PDF_EXTRACTOR_SECRET"] = "unit-test-secret"
        try:
            result = await extract_pdf(
                ExtractRequest(mime_type="application/pdf", data_base64=base64.b64encode(raw_pdf).decode("ascii")),
                None,
                "unit-test-secret",
            )
        finally:
            if previous is None:
                os.environ.pop("ONE_PDF_EXTRACTOR_SECRET", None)
            else:
                os.environ["ONE_PDF_EXTRACTOR_SECRET"] = previous

        self.assertEqual(result["scanned_pages"], [1])
        self.assertEqual(len(result["vision_pages"]), 1)
        self.assertEqual(result["vision_pages"][0]["page"], 1)
        self.assertEqual(result["vision_pages"][0]["mime_type"], "image/jpeg")
        self.assertTrue(result["needs_vision"])


class RetrievalPreparationTests(unittest.TestCase):
    def test_keeps_source_and_page_provenance(self):
        nodes = prepare_nodes([{
            "source": "Document JSON: timetable.pdf",
            "document_id": "doc-1",
            "page": 2,
            "content": "Subject | Date\\nDBMS | 12 January 2027",
        }])
        self.assertEqual(len(nodes), 1)
        self.assertEqual(nodes[0].metadata["source"], "Document JSON: timetable.pdf")
        self.assertEqual(nodes[0].metadata["page"], 2)
        self.assertIn("DBMS", nodes[0].get_content())

    def test_splits_page_labelled_ocr_and_keeps_exact_page_provenance(self):
        nodes = prepare_nodes([{
            "source": "File: semester-exam.pdf",
            "document_id": "doc-pages",
            "content": "[Page 1]\\nOverview and instructions\\n[Page 2]\\nDBMS exam: 12 January 2027 at 09:00 AM\\n[Page 3]\\nAEC exam: 13 January 2027",
        }])
        self.assertEqual([node.metadata.get("page") for node in nodes], [1, 2, 3])
        self.assertEqual({node.metadata["document_id"] for node in nodes}, {"doc-pages"})
        self.assertIn("DBMS exam", nodes[1].get_content())
        self.assertIn("AEC exam", nodes[2].get_content())

    def test_splits_long_pages_without_losing_page_number(self):
        nodes = prepare_nodes([{
            "source": "File: long.pdf",
            "content": "[Page 7]\\n" + ("important detail " * 600),
        }])
        self.assertGreater(len(nodes), 1)
        self.assertTrue(all(node.metadata.get("page") == 7 for node in nodes))
        self.assertTrue(all(len(node.get_content()) <= 4_000 for node in nodes))

    def test_ignores_empty_or_unlabelled_documents(self):
        nodes = prepare_nodes([
            {"source": " ", "content": "private text"},
            {"source": "File: blank.pdf", "content": "  "},
            {"source": "File: useful.pdf", "content": "useful content"},
        ])
        self.assertEqual(len(nodes), 1)
        self.assertEqual(nodes[0].metadata["source"], "File: useful.pdf")

    def test_llamaindex_hybrid_dependencies_are_importable(self):
        from llama_index.core import VectorStoreIndex
        from llama_index.core.retrievers import QueryFusionRetriever
        from llama_index.embeddings.google_genai import GoogleGenAIEmbedding
        from llama_index.retrievers.bm25 import BM25Retriever

        self.assertTrue(all((VectorStoreIndex, QueryFusionRetriever, GoogleGenAIEmbedding, BM25Retriever)))

    def test_caps_input_and_content(self):
        nodes = prepare_nodes([{
            "source": "File: large.pdf",
            "content": "x" * 25_000,
        }])
        self.assertEqual(sum(len(node.get_content()) for node in nodes), 20_000)
        self.assertTrue(all(len(node.get_content()) <= 4_000 for node in nodes))


if __name__ == "__main__":
    unittest.main()
