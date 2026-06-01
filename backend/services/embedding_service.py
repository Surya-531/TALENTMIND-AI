"""
Embedding service – sentence-transformers + ChromaDB vector store.
"""
from typing import List, Optional
from config import settings

# chromadb is optional on Windows without build tools. Attempt import, else
# provide a lightweight in-memory fallback so the app can run without native
# dependencies during development.
try:
    import chromadb
    from chromadb.config import Settings as ChromaSettings
    _HAS_CHROMADB = True
except Exception:
    chromadb = None
    ChromaSettings = None
    _HAS_CHROMADB = False

# Lazy import to avoid loading the model at startup
_model = None


def _get_model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        _model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
    return _model


# ChromaDB client (persistent)
_chroma_client: Optional[object] = None
_collections: dict = {}


def get_chroma_client() -> object:
    global _chroma_client
    if _chroma_client is None:
        if _HAS_CHROMADB:
            _chroma_client = chromadb.PersistentClient(
                path=settings.CHROMA_PERSIST_DIR,
                settings=ChromaSettings(anonymized_telemetry=False),
            )
        else:
            # Minimal in-memory stub used when chromadb isn't installed.
            class _InMemoryCollection:
                def __init__(self):
                    self._docs = {}

                def upsert(self, ids=None, embeddings=None, documents=None, metadatas=None):
                    for i, _id in enumerate(ids or []):
                        self._docs[_id] = {
                            "document": (documents or [])[i] if documents else "",
                            "metadata": (metadatas or [])[i] if metadatas else {},
                            "embedding": (embeddings or [])[i] if embeddings else None,
                        }

                def count(self):
                    return len(self._docs)

                def query(self, query_embeddings=None, n_results=10, include=None, **kwargs):
                    # Return empty result set to keep behavior safe.
                    return {"ids": [[]], "documents": [[]], "metadatas": [[]], "distances": [[]]}

            class _InMemoryClient:
                def __init__(self):
                    self._cols = {}

                def get_or_create_collection(self, name, **kwargs):
                    if name not in self._cols:
                        self._cols[name] = _InMemoryCollection()
                    return self._cols[name]

            _chroma_client = _InMemoryClient()
    return _chroma_client


def get_collection(name: str):
    client = get_chroma_client()
    if name not in _collections:
        _collections[name] = client.get_or_create_collection(
            name=name,
            metadata={"hnsw:space": "cosine"},
        )
    return _collections[name]


def embed(texts: List[str]) -> List[List[float]]:
    model = _get_model()
    embeddings = model.encode(texts, convert_to_numpy=True, normalize_embeddings=True)
    return embeddings.tolist()


def upsert_document(
    collection_name: str,
    doc_id: str,
    text: str,
    metadata: dict = None,
) -> None:
    collection = get_collection(collection_name)
    embedding = embed([text])[0]
    collection.upsert(
        ids=[doc_id],
        embeddings=[embedding],
        documents=[text],
        metadatas=[metadata or {}],
    )


def query_similar(
    collection_name: str,
    query_text: str,
    n_results: int = 10,
) -> dict:
    collection = get_collection(collection_name)
    query_embedding = embed([query_text])[0]
    try:
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=min(n_results, collection.count()),
            include=["documents", "metadatas", "distances"],
        )
        return results
    except Exception:
        return {"ids": [[]], "documents": [[]], "metadatas": [[]], "distances": [[]]}


def cosine_similarity_score(text1: str, text2: str) -> float:
    """Return cosine similarity (0-1) between two texts."""
    import numpy as np
    embeddings = embed([text1, text2])
    v1 = np.array(embeddings[0])
    v2 = np.array(embeddings[1])
    # Vectors are already normalized
    score = float(np.dot(v1, v2))
    return max(0.0, min(1.0, score))
