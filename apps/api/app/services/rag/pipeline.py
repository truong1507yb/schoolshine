import io
import logging
from pathlib import Path

import chromadb
import docx
from llama_index.core import Document, StorageContext, VectorStoreIndex
from llama_index.core.node_parser import SentenceSplitter
from llama_index.vector_stores.chroma import ChromaVectorStore
from pypdf import PdfReader

from app.core.config import settings
from app.services.rag.embedder import get_embedding_model


logger = logging.getLogger(__name__)


class RagPipeline:
    def __init__(self) -> None:
        self._splitter = SentenceSplitter(chunk_size=512, chunk_overlap=64)
        self._client: chromadb.HttpClient | None = None

    def _vector_store(self) -> ChromaVectorStore:
        return ChromaVectorStore(chroma_collection=self._get_collection())

    def _get_collection(self):
        if self._client is None:
            self._client = chromadb.HttpClient(host=settings.chroma_host, port=settings.chroma_port)
        return self._client.get_or_create_collection(settings.chroma_collection)

    async def ingest_document(
        self,
        *,
        document_id: str,
        filename: str,
        content_type: str,
        file_bytes: bytes,
    ) -> int:
        text = self._extract_text(filename=filename, content_type=content_type, file_bytes=file_bytes)
        documents = [Document(text=text, metadata={"document_id": document_id, "filename": filename})]
        nodes = self._splitter.get_nodes_from_documents(documents)
        storage_context = StorageContext.from_defaults(vector_store=self._vector_store())
        VectorStoreIndex(
            nodes=nodes,
            storage_context=storage_context,
            embed_model=get_embedding_model(),
        )
        return len(nodes)

    async def retrieve(self, query: str) -> str:
        try:
            index = VectorStoreIndex.from_vector_store(
                vector_store=self._vector_store(),
                embed_model=get_embedding_model(),
            )
            retriever = index.as_retriever(similarity_top_k=4)
            nodes = await retriever.aretrieve(query)
            return "\n\n".join(node.get_content() for node in nodes)
        except Exception as exc:
            logger.warning("RAG retrieval failed.", exc_info=True)
            raise RuntimeError("Không thể truy xuất tài liệu. Kiểm tra kết nối ChromaDB và embedding model.") from exc

    async def delete_document(self, document_id: str) -> None:
        self._get_collection().delete(where={"document_id": document_id})

    def store_upload(self, filename: str, file_bytes: bytes) -> str:
        settings.uploads_path.mkdir(parents=True, exist_ok=True)
        target = settings.uploads_path / filename
        target.write_bytes(file_bytes)
        return str(target)

    def _extract_text(self, *, filename: str, content_type: str, file_bytes: bytes) -> str:
        suffix = Path(filename).suffix.lower()
        if suffix == ".pdf" or content_type == "application/pdf":
            reader = PdfReader(io.BytesIO(file_bytes))
            return "\n".join(page.extract_text() or "" for page in reader.pages)
        if suffix == ".docx" or content_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
            document = docx.Document(io.BytesIO(file_bytes))
            return "\n".join(paragraph.text for paragraph in document.paragraphs)
        raise ValueError("Only PDF and DOCX uploads are supported.")


rag_pipeline = RagPipeline()
