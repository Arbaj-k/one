from __future__ import annotations

from typing import Any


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
        page = item.get("page")
        metadata = {"source": source}
        if isinstance(page, int) and 1 <= page <= 300:
            metadata["page"] = page
        doc_id = str(item.get("document_id") or "")[:128]
        if doc_id:
            metadata["document_id"] = doc_id
        nodes.append(TextNode(text=content, metadata=metadata))
        total += len(content)
        if total >= max_chars:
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
