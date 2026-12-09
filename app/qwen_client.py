import json
from openai import AsyncOpenAI
from app.config import settings
from app.schemas import CatalogPlan, QwenRecommendationsWrapper, UserPlanRecommendation, UserUsageRecord
from app.analytics import summarize_users_for_prompt

SYSTEM_PROMPT = """You are a telecom cost-optimization analyst for Africell Angola (AOA).
Given user consumption metrics from the prior period and available plans, recommend the best plan for NEXT month so each user avoids overspending while meeting their actual data, voice, and SMS needs.

Rules:
1. If a user has low data utilization (< 65%) and high spend, consider downsizing or moving to a better-fit bundle so they don't pay for unused quota or frequent short renewals.
2. If status is "quota_exhausted" or utilization is near 100%, evaluate whether a larger or better-value bundle prevents costly repeated top-ups or out-of-bundle charges.
3. Keep `estimated_savings_aoa` equal to `max(0.0, round(current_spend_aoa - estimated_next_month_spend_aoa, 2))`.
4. Return ONLY valid JSON matching the requested schema.
"""


class QwenPlanAdvisor:
    def __init__(self) -> None:
        self.client = AsyncOpenAI(
            api_key=settings.dashscope_api_key,
            base_url=settings.qwen_base_url,
        )

    async def recommend_batch(
        self,
        period: str,
        currency: str,
        users: list[UserUsageRecord],
        plans: list[CatalogPlan],
    ) -> list[UserPlanRecommendation]:
        user_payload = summarize_users_for_prompt(users)
        plans_payload = [p.model_dump() for p in plans]

        user_prompt = (
            f"Billing period analyzed: {period} | Currency: {currency}\n\n"
            f"Available plans:\n{json.dumps(plans_payload, indent=2)}\n\n"
            f"Users consumption data:\n{json.dumps(user_payload, indent=2)}\n\n"
            "Return a JSON object with a top-level 'recommendations' array containing one entry per user_id."
        )

        response = await self.client.chat.completions.create(
            model=settings.qwen_model,
            temperature=settings.qwen_temperature,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
        )

        raw_content = response.choices[0].message.content or "{}"
        parsed = QwenRecommendationsWrapper.model_validate_json(raw_content)
        return parsed.recommendations
