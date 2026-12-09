from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.analytics import DEFAULT_AFRICELL_PLANS
from app.config import settings
from app.qwen_client import QwenPlanAdvisor
from app.schemas import BatchRecommendationResponse, RecommendationRequest, UserPlanRecommendation

app = FastAPI(
    title="Africell Angola Next-Month Plan Recommender API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "null",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

advisor = QwenPlanAdvisor()


@app.get("/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok", "model": settings.qwen_model}


@app.post("/api/v1/recommendations/next-month", response_model=BatchRecommendationResponse)
async def recommend_next_month_plans(payload: RecommendationRequest) -> BatchRecommendationResponse:
    users = payload.dataset.users
    if not users:
        raise HTTPException(status_code=400, detail="Dataset 'users' list cannot be empty.")

    catalog = payload.available_plans or DEFAULT_AFRICELL_PLANS
    all_recs: list[UserPlanRecommendation] = []

    for start in range(0, len(users), payload.max_users_per_batch):
        chunk = users[start : start + payload.max_users_per_batch]
        try:
            chunk_recs = await advisor.recommend_batch(
                period=payload.dataset.period,
                currency=payload.dataset.currency,
                users=chunk,
                plans=catalog,
            )
            all_recs.extend(chunk_recs)
        except Exception as exc:
            raise HTTPException(
                status_code=502,
                detail=f"Qwen3.5 recommendation failed: {exc}",
            ) from exc

    total_current = round(sum(r.current_spend_aoa for r in all_recs), 2)
    total_next = round(sum(r.estimated_next_month_spend_aoa for r in all_recs), 2)
    total_savings = round(max(0.0, total_current - total_next), 2)

    return BatchRecommendationResponse(
        operator=payload.dataset.operator,
        country=payload.dataset.country,
        currency=payload.dataset.currency,
        period=payload.dataset.period,
        model_used=settings.qwen_model,
        processed_users=len(all_recs),
        total_current_spend_aoa=total_current,
        total_estimated_next_month_spend_aoa=total_next,
        total_estimated_savings_aoa=total_savings,
        recommendations=all_recs,
    )
