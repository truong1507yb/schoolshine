from fastapi import APIRouter

from app.schemas.health import HealthCheckResponse

router = APIRouter(prefix="/health")


@router.get("", response_model=HealthCheckResponse, summary="Health check")
async def health_check() -> HealthCheckResponse:
    return HealthCheckResponse(status="ok", service="schoolshine-api")
