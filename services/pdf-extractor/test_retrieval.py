import unittest

from retrieval import prepare_nodes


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
        self.assertEqual(len(nodes[0].get_content()), 20_000)


if __name__ == "__main__":
    unittest.main()
