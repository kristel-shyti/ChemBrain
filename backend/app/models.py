from typing import Any, Literal

from pydantic import BaseModel, Field


SafetyLevel = Literal["green", "yellow", "red", "unknown"]


class Candidate(BaseModel):
    drug: str
    approved_for: str
    target: str
    ic50: str | None = None
    evidence_score: float = Field(ge=0, le=1)
    safety: SafetyLevel
    composite_score: float = Field(ge=0, le=1)
    rationale: str
    reaction_brief: str
    structure_image_url: str | None = None
    safety_detail: str | None = None
    data_confidence: str | None = None
    binding_site: str | None = None
    source_urls: list[str] = Field(default_factory=list)
    raw: dict[str, Any] = Field(default_factory=dict)


class QueryResponse(BaseModel):
    disease: str
    source: Literal["cache", "live"]
    candidates: list[Candidate]
    warnings: list[str] = Field(default_factory=list)


class DemoDisease(BaseModel):
    disease: str
    slug: str
    candidate_count: int
