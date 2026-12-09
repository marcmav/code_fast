from app.schemas import CatalogPlan, UserUsageRecord

DEFAULT_AFRICELL_PLANS: list[CatalogPlan] = [
    CatalogPlan(
        plan_name="Mensal 1.5GB/30D",
        plan_type="prepaid_bundle",
        data_mb=1536,
        validity_days=30,
        price_aoa=1500,
    ),
    CatalogPlan(
        plan_name="Mensal 2.5GB/30D",
        plan_type="prepaid_bundle",
        data_mb=2560,
        validity_days=30,
        price_aoa=2000,
    ),
    CatalogPlan(
        plan_name="Mensal 4GB/30D",
        plan_type="prepaid_bundle",
        data_mb=4096,
        validity_days=30,
        price_aoa=3000,
    ),
    CatalogPlan(
        plan_name="Mensal 8GB/30D",
        plan_type="prepaid_bundle",
        data_mb=8192,
        validity_days=30,
        price_aoa=5000,
    ),
    CatalogPlan(
        plan_name="Mensal 18GB/30D",
        plan_type="prepaid_bundle",
        data_mb=18432,
        validity_days=30,
        price_aoa=10000,
    ),
    CatalogPlan(
        plan_name="Afrinet 5GB/7D",
        plan_type="prepaid_bundle",
        data_mb=5120,
        validity_days=7,
        price_aoa=2000,
    ),
    CatalogPlan(
        plan_name="Socializa 500MB/1D",
        plan_type="prepaid_bundle",
        data_mb=500,
        validity_days=1,
        price_aoa=200,
    ),
]


def summarize_users_for_prompt(users: list[UserUsageRecord]) -> list[dict]:
    summaries = []
    for u in users:
        utilization = (
            round((u.data_used_mb / u.data_allocated_mb) * 100, 1)
            if u.data_allocated_mb > 0
            else 0.0
        )
        summaries.append(
            {
                "user_id": u.user_id,
                "msisdn_masked": u.msisdn_masked,
                "plan_name": u.plan_name,
                "plan_type": u.plan_type,
                "data_allocated_mb": u.data_allocated_mb,
                "data_used_mb": u.data_used_mb,
                "data_remaining_mb": u.data_remaining_mb,
                "data_utilization_pct": utilization,
                "voice_minutes_used": u.voice_minutes_used,
                "sms_sent": u.sms_sent,
                "network_tech_primary": u.network_tech_primary,
                "spend_aoa": u.spend_aoa,
                "status": u.status,
            }
        )
    return summaries
