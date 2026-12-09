import json
import sys
import requests

BASE_URL = "http://127.0.0.1:8000"
RECOMMEND_ENDPOINT = f"{BASE_URL}/api/v1/recommendations/next-month"

# Simulated frontend payload for user AFR-AO-1001
frontend_payload = {
    "dataset": {
        "operator": "Africell Angola",
        "country": "AO",
        "currency": "AOA",
        "period": "2026-11",
        "record_count": 1,
        "users": [
            {
                "user_id": "AFR-AO-1001",
                "msisdn_masked": "+24495XXXX001",
                "plan_name": "Socializa 500MB/7D",
                "plan_type": "prepaid_bundle",
                "data_allocated_mb": 500,
                "data_used_mb": 342.5,
                "data_remaining_mb": 157.5,
                "voice_minutes_used": 18,
                "sms_sent": 9,
                "network_tech_primary": "4G",
                "spend_aoa": 200,
                "status": "active",
            }
        ],
    }
}


def run_test() -> None:
    # 1. Verify the FastAPI server is reachable
    try:
        health = requests.get(f"{BASE_URL}/health", timeout=5)
        health.raise_for_status()
        print("Health check:", health.json())
    except requests.RequestException as exc:
        print(f"Server unreachable at {BASE_URL}: {exc}")
        sys.exit(1)

    # 2. Send AFR-AO-1001 usage data to the recommender endpoint
    try:
        response = requests.post(
            RECOMMEND_ENDPOINT,
            json=frontend_payload,
            timeout=60,
        )
    except requests.RequestException as exc:
        print(f"Request failed: {exc}")
        sys.exit(1)

    print(f"\nHTTP Status: {response.status_code}")
    if not response.ok:
        print("Error body:", response.text)
        sys.exit(1)

    data = response.json()
    print("\nRaw API JSON Response:")
    print(json.dumps(data, indent=2, ensure_ascii=False))

    # 3. Render a frontend-style summary card
    rec = data["recommendations"][0]
    print("\n--- Frontend UI Preview ---")
    print(f"User:             {rec['user_id']} ({rec['msisdn_masked']})")
    print(f"Current Plan:     {rec['current_plan']} ({rec['current_spend_aoa']} AOA)")
    print(f"Recommended Plan: {rec['recommended_plan']} ({rec['estimated_next_month_spend_aoa']} AOA)")
    print(f"Est. Savings:     {rec['estimated_savings_aoa']} AOA [{rec['savings_strategy']}]")
    print(f"Reasoning:        {rec['reasoning']}")


if __name__ == "__main__":
    run_test()
