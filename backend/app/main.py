from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles

from app.cache import get_cached_disease, list_demo_diseases
from app.models import DemoDisease, QueryResponse
from app.pipeline import PipelineError, run_live_pipeline

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"

app = FastAPI(
    title="Drug Repurposing Intelligence Engine",
    description="Prototype backend for cache-first drug repurposing search.",
    version="0.1.0",
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/demo-diseases", response_model=list[DemoDisease])
def demo_diseases() -> list[DemoDisease]:
    return list_demo_diseases()


@app.get("/query", response_model=QueryResponse)
async def query_disease(
    disease: str = Query(..., min_length=2),
    live: bool = Query(False, description="Try live APIs if no cache exists."),
    refresh: bool = Query(False, description="Bypass cache and refresh from live APIs."),
) -> QueryResponse:
    cached = get_cached_disease(disease)
    if cached is not None and not refresh:
        return cached

    if not live and not refresh:
        raise HTTPException(
            status_code=404,
            detail=(
                "No cached prototype result found for this disease yet. "
                "Try a disease from /demo-diseases or call with live=true."
            ),
        )

    try:
        return await run_live_pipeline(disease, cache_result=cached is None or refresh)
    except PipelineError as exc:
        if cached is not None:
            cached.warnings.append(f"Live refresh failed: {exc}")
            return cached
        raise HTTPException(status_code=502, detail=str(exc)) from exc


if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
