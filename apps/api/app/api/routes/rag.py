from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db_session
from app.core.security import get_current_user
from app.models.document import RagDocument
from app.models.user import User
from app.schemas.rag import RagDocumentResponse
from app.services.rag.pipeline import rag_pipeline


router = APIRouter(prefix="/rag", tags=["rag"])


_MAX_UPLOAD_BYTES = 20 * 1024 * 1024  # 20 MB


@router.post("/upload", response_model=RagDocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> RagDocumentResponse:
    filename = Path(file.filename or "upload").name
    content = await file.read()
    if len(content) > _MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File quá lớn. Giới hạn tối đa là {_MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
        )
    document = RagDocument(
        user_id=current_user.id,
        filename=filename,
        content_type=file.content_type or "application/octet-stream",
        storage_path="",
        chunk_count=0,
    )
    session.add(document)
    await session.flush()

    try:
        storage_path = rag_pipeline.store_upload(f"{document.id}_{filename}", content)
        chunk_count = await rag_pipeline.ingest_document(
            document_id=document.id,
            filename=filename,
            content_type=file.content_type or "",
            file_bytes=content,
        )
    except ValueError as exc:
        await session.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except Exception as exc:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Không thể xử lý tài liệu: {exc}",
        ) from exc

    document.storage_path = storage_path
    document.chunk_count = chunk_count
    await session.commit()
    await session.refresh(document)
    return RagDocumentResponse.model_validate(document)


@router.get("/documents", response_model=list[RagDocumentResponse])
async def list_documents(
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> list[RagDocumentResponse]:
    result = await session.execute(
        select(RagDocument).where(RagDocument.user_id == current_user.id).order_by(RagDocument.created_at.desc())
    )
    return [RagDocumentResponse.model_validate(item) for item in result.scalars().all()]


@router.delete("/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: str,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> None:
    result = await session.execute(
        select(RagDocument).where(RagDocument.id == document_id, RagDocument.user_id == current_user.id)
    )
    document = result.scalar_one_or_none()
    if document is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    try:
        await rag_pipeline.delete_document(document.id)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Không thể xoá vector: {exc}",
        ) from exc
    await session.delete(document)
    await session.commit()
