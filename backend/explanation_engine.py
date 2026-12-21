
"""
REWARDZA — Explanation Engine
Version 1.3

Converts recommendation results into customer-friendly
explanations using programme database information.

Verification labels distinguish independently verified,
partially verified and historically recorded information.

Version 1.3 improvements:
- Prevents internal database status values leaking to customers.
- Improves customer-facing explanations.
- Reduces repetitive verification warnings.
- Distinguishes category relevance from confirmed reward benefits.
- Preserves recorded information without upgrading its status.
"""

from typing import Any


VERSION = "1.3"

VERIFIED_STATUSES = {
    "verified",
    "verified_general",
    "verified_offer_based",
}

RECORDED_STATUSES = {
    "verified_in_existing_dataset",
}

INTERNAL_STATUS_VALUES = {
    "not_applicable_or_not_verified",
    "not_applicable",
    "not_verified",
    "verified_in_existing_dataset",
    "verified_general",
    "verified_offer_based",
    "partial",
    "unverified",
    "unknown",
    "insufficient_verification",
}


def is_internal_status_text(value: str) -> bool:
    """
    Prevent internal database status identifiers
    from appearing in customer-facing explanations.
    """

    normalized = value.strip().lower()

    return normalized in INTERNAL_STATUS_VALUES


def get_field_status(programme: dict, field: str) -> str:
    statuses = programme.get("field_status", {})

    if not isinstance(statuses, dict):
        return "not_verified"

    status = statuses.get(field, "not_verified")

    if not isinstance(status, str):
        return "not_verified"

    return status.strip().lower()


def is_verified(status: str) -> bool:
    return status in VERIFIED_STATUSES


def is_recorded(status: str) -> bool:
    return status in RECORDED_STATUSES


def get_text(value: Any) -> str:
    """
    Convert database values into readable text.

    Internal status identifiers are excluded so they
    cannot accidentally appear in customer explanations.
    """

    if value is None:
        return ""

    if isinstance(value, str):
        cleaned = value.strip()

        if not cleaned or is_internal_status_text(cleaned):
            return ""

        return cleaned

    if isinstance(value, (int, float, bool)):
        return str(value)

    if isinstance(value, list):
        parts = []

        for item in value:
            cleaned = get_text(item)

            if cleaned and cleaned not in parts:
                parts.append(cleaned)

        return "; ".join(parts)

    if isinstance(value, dict):
        parts = []

        for key, item in value.items():
            cleaned = get_text(item)

            if cleaned:
                parts.append(f"{key}: {cleaned}")

        return "; ".join(parts)

    return ""


def get_restrictions(programme: dict) -> list[str]:
    restrictions = programme.get("restrictions", [])

    if isinstance(restrictions, str):
        restrictions = [restrictions]

    if not isinstance(restrictions, list):
        return []

    results = []

    for item in restrictions:
        restriction = get_text(item)

        if restriction and restriction not in results:
            results.append(restriction)

    return results


def get_field_content(data: dict) -> str:
    """
    Build readable explanations from recorded programme data.

    Only customer-relevant fields are included.
    Internal status values are excluded.
    """

    preferred_fields = [
        "mechanism",
        "rate",
        "rule",
        "qualification",
        "qualifying_spend",
        "joining",
    ]

    parts = []

    for key in preferred_fields:
        value = get_text(data.get(key))

        if value and value not in parts:
            parts.append(value)

    return "; ".join(parts)


def explain_field(
    programme: dict,
    field: str,
    display_name: str,
) -> dict[str, str]:

    data = programme.get(field, {})

    if not isinstance(data, dict):
        data = {}

    status = get_field_status(programme, field)
    content = get_field_content(data)

    # Independently verified information
    if is_verified(status):

        explanation = content or (
            f"{display_name} information is marked as verified, "
            "but no detailed mechanism is recorded."
        )

        if status == "verified_offer_based":
            explanation += (
                " Exact benefits and conditions depend on "
                "the individual offer."
            )

        return {
            "status": status,
            "label": (
                "Verified — offer-dependent"
                if status == "verified_offer_based"
                else "Verified information"
            ),
            "explanation": explanation,
        }

    # Information recorded in the database but not
    # independently confirmed as currently accurate.
    if is_recorded(status):

        explanation = (
            f"{content}. "
            if content
            else ""
        )

        explanation += (
            "Recorded in RewardZA's database, but current "
            "accuracy has not been independently confirmed."
        )

        return {
            "status": status,
            "label": "Recorded — confirmation needed",
            "explanation": explanation,
        }

    # Partially verified information
    if status == "partial":

        explanation = (
            f"{content}. "
            if content
            else f"{display_name} information is incomplete. "
        )

        explanation += (
            "Some details remain unverified."
        )

        return {
            "status": status,
            "label": "Partially verified",
            "explanation": explanation,
        }

    # Information without sufficient verification
    return {
        "status": status,
        "label": "Not verified",
        "explanation": (
            f"RewardZA does not currently have sufficient "
            f"verified information about this programme's "
            f"{display_name.lower()} details."
        ),
    }


def build_recommendation_explanation(
    programme: dict,
    recommendation: dict,
    purchase_category: str | None = None,
) -> dict[str, Any]:

    name = get_text(programme.get("name")) or "This programme"

    earning = explain_field(
        programme,
        "earning",
        "Earning",
    )

    redemption = explain_field(
        programme,
        "redemption",
        "Redemption",
    )

    expiry = explain_field(
        programme,
        "expiry",
        "Expiry",
    )

    categories = recommendation.get(
        "programme_categories",
        programme.get("category", []),
    )

    if isinstance(categories, str):
        categories = [categories]

    category_text = ", ".join(
        str(category).replace("_", " ")
        for category in categories
    ) or "the selected purchase category"

    requested_category = (
        purchase_category.strip().replace("_", " ")
        if isinstance(purchase_category, str)
        and purchase_category.strip()
        else None
    )

    # Explain why the programme matches the purchase category.
    if requested_category:

        why_recommended = (
            f"{name} is listed under {requested_category}, "
            "which directly matches your selected "
            "purchase category."
        )

    else:

        why_recommended = (
            f"{name} is listed under {category_text}, "
            "which matches your selected purchase category."
        )

    # Clearly distinguish category relevance from
    # confirmation that a customer will receive rewards.
    earning_status = get_field_status(programme, "earning")
    redemption_status = get_field_status(programme, "redemption")

    if (
        not is_verified(earning_status)
        or not is_verified(redemption_status)
    ):

        why_recommended += (
            " This establishes category relevance, not a "
            "guarantee of savings or reward eligibility. "
            "Some reward mechanics still require verification."
        )

    restrictions = get_restrictions(programme)

    if not restrictions:
        restrictions = [
            "No detailed restrictions are recorded in the "
            "current RewardZA reference."
        ]

    # Build verification gaps without exposing internal
    # database identifiers to customers.
    verification_gaps = []

    for field, label in [
        ("earning", "Earning"),
        ("redemption", "Redemption"),
        ("expiry", "Expiry"),
    ]:

        status = get_field_status(programme, field)

        if not is_verified(status):

            if is_recorded(status):

                message = (
                    f"{label} information is recorded but "
                    "requires current confirmation."
                )

            elif status == "partial":

                message = (
                    f"{label} information is partially verified."
                )

            else:

                message = (
                    f"{label} information has not been sufficiently "
                    "verified."
                )

            verification_gaps.append({
                "field": label,
                "status": status,
                "message": message,
            })

    # Conditions summary
    if recommendation.get("offer_conditions") == "conditional":

        condition_summary = (
            "Qualifying conditions or restrictions apply. "
            "Actual benefits may depend on the products "
            "purchased and the programme's terms."
        )

    else:

        condition_summary = (
            "No specific conditional earning rule has been "
            "established. This does not guarantee unrestricted "
            "eligibility."
        )

    # Customer-facing summary.
    # Individual field explanations remain available above.
    customer_summary = (
        f"{name} matches your selected purchase category. "
        f"Earning: {earning['label']}. "
        f"Redemption: {redemption['label']}. "
        f"Expiry: {expiry['label']}."
    )

    if verification_gaps:

        customer_summary += (
            " Some programme information requires further "
            "verification. Review the individual field details "
            "before relying on the advertised benefits."
        )

    return {
        "programme_id": programme.get("programme_id"),
        "programme_name": name,
        "recommendation_status": recommendation.get(
            "recommendation_status"
        ),
        "reward_type": recommendation.get("reward_type"),
        "why_recommended": why_recommended,
        "earning": earning,
        "redemption": redemption,
        "expiry": expiry,
        "conditions": {
            "summary": condition_summary,
            "restrictions": restrictions,
        },
        "unverified_details": verification_gaps,
        "verification_gaps": verification_gaps,
        "customer_summary": customer_summary,
        "sources": programme.get("sources", []),
        "verified_at": programme.get("verified_at"),
        "confidence": programme.get("confidence"),
        "disclaimer": (
            "RewardZA recommendations use a curated reference "
            "database, not live provider account or promotion "
            "data. Recorded information may require current "
            "confirmation. Actual benefits depend on provider "
            "terms and individual eligibility."
        ),
    }
