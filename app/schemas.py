from typing import Literal
from pydantic import BaseModel, Field, computed_field


class UserUsageRecord(BaseModel):
    user_id: str
    msisdn_masked: str
    plan_name: str
    plan_type: str
    data_allocated_mb: float = Field(ge=0)
    data_used_mb: float = Field(ge=0)
    data_remaining_mb: float = Field(ge=0)
    voice_minutes_used: float = Field(ge=0)
    sms_sent: int = Field(ge=0)
    network_tech_primary: str
    spend_aoa: float = Field(ge=0)
    status: str

    @computed_field
    @property
    def data_utilization_pct(self) -> float:
        if self.data_allocated_mb <= 0:
            return 0.0
        return round((self.data_used_mb / self.data_allocated_mb) * 100, 2)


class ConsumptionDataset(BaseModel):
    operator: str
    country: str
    currency: str = "AOA"
    period: str
    record_count: int = Field(ge=0)
    users: list[UserUsageRecord]


class CatalogPlan(BaseModel):
    plan_name: str
    plan_type: str
    data_mb: float
    voice_minutes: float = 0
    sms_included: int = 0
    validity_days: int
    price_aoa: float


class RecommendationRequest(BaseModel):
    dataset: ConsumptionDataset
    available_plans: list[CatalogPlan] | None = None
    max_users_per_batch: int = Field(default=50, ge=1, le=200)


class UserPlanRecommendation(BaseModel):
    user_id: str
    msisdn_masked: str
    current_plan: str
    current_spend_aoa: float
    recommended_plan: str
    estimated_next_month_spend_aoa: float
    estimated_savings_aoa: float
    savings_strategy: Literal[
        "downsize_overprovisioned",
        "upgrade_to_stop_topups",
        "switch_to_longer_validity",
        "match_combo_usage",
        "keep_current_plan",
    ]
    reasoning: str


class BatchRecommendationResponse(BaseModel):
    operator: str
    country: str
    currency: str
    period: str
    model_used: str
    processed_users: int
    total_current_spend_aoa: float
    total_estimated_next_month_spend_aoa: float
    total_estimated_savings_aoa: float
    recommendations: list[UserPlanRecommendation]


class QwenRecommendationsWrapper(BaseModel):
    recommendations: list[UserPlanRecommendation]
