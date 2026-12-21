
"""
REWARDZA — Recommendation Engine
Version 3.2

Explicit category matching.
Programme-specific reward classification.
Verification-aware recommendation ranking.
Wallet-aware recommendations.

No invented reward values or eligibility claims.
"""

from typing import Any


# ==================================================
# 1. CATEGORY ALIASES
# ==================================================

CATEGORY_ALIASES = {
    "grocery": "groceries",
    "supermarket": "groceries",
    "supermarkets": "groceries",
    "food_retail": "groceries",

    "clothing": "fashion",
    "apparel": "fashion",
    "shoes": "fashion",
    "footwear": "fashion",

    "restaurant": "restaurants",
    "dining": "restaurants",
    "fast_food": "restaurants",
    "food": "restaurants",
    "coffee": "restaurants",

    "petrol": "fuel",
    "diesel": "fuel",
    "service_stations": "fuel",

    "pharmacies": "pharmacy",
    "healthcare": "pharmacy",
    "health": "pharmacy",
    "health_retail": "pharmacy",

    "bank": "banking",
    "financial_services": "banking",

    "airlines": "travel",
    "flights": "travel",
    "hotels": "travel",
    "accommodation": "travel",
    "tourism": "travel",

    "movies": "entertainment",
    "cinema": "entertainment",
    "streaming": "entertainment",

    "technology": "electronics",
    "computers": "electronics",

    "telecoms": "telecommunications",
    "mobile": "telecommunications",
    "airtime": "telecommunications",
    "data": "telecommunications",
    "internet": "telecommunications",

    "homeware": "home",
    "home_improvement": "home",
}


# ==================================================
# 2. CATEGORY NORMALISATION
# ==================================================

def normalise_category(value: str) -> str:
    category = (
        str(value)
        .strip()
        .lower()
        .replace(" ", "_")
        .replace("-", "_")
    )

    return CATEGORY_ALIASES.get(category, category)


def get_programme_categories(programme: dict) -> set[str]:
    categories = programme.get("category", [])

    if isinstance(categories, str):
        categories = [categories]

    if not isinstance(categories, list):
        return set()

    return {
        normalise_category(category)
        for category in categories
        if isinstance(category, str) and category.strip()
    }


def match_programme_category(
    programme: dict,
    purchase_category: str,
) -> tuple[bool, str]:

    requested = normalise_category(purchase_category)

    programme_categories = get_programme_categories(programme)

    if requested in programme_categories:
        return True, "direct"

    return False, "none"


# ==================================================
# 3. DATABASE VERIFICATION
# ==================================================

VERIFIED_STATUSES = {
    "verified",
    "verified_general",
    "verified_offer_based",
}


def get_field_status(programme: dict, field: str) -> str:
    statuses = programme.get("field_status", {})

    if not isinstance(statuses, dict):
        return "not_verified"

    value = statuses.get(field, "not_verified")

    if not isinstance(value, str):
        return "not_verified"

    return value.strip().lower()


def is_verified(status: str) -> bool:
    return status in VERIFIED_STATUSES


# ==================================================
# 4. REWARD TYPE CLASSIFICATION
# ==================================================

PROGRAMME_REWARD_OVERRIDES = {
    "better rewards": "automatic_discount",
    "mydifference": "mixed_rewards",
    "sasol rewards": "points",
    "shell v+ rewards": "cashback",
}


def classify_reward_type(programme: dict) -> dict[str, str]:

    name = str(
        programme.get("name", "")
    ).strip().lower()

    earning = programme.get("earning", {})
    redemption = programme.get("redemption", {})

    if not isinstance(earning, dict):
        earning = {}

    if not isinstance(redemption, dict):
        redemption = {}

    earning_text = str(
        earning.get("mechanism", "")
    ).lower()

    redemption_text = str(
        redemption.get("mechanism", "")
    ).lower()

    # Programme-specific classifications.
    # These describe reward mechanisms, not guaranteed values.

    if name in PROGRAMME_REWARD_OVERRIDES:

        reward_type = PROGRAMME_REWARD_OVERRIDES[name]

    else:

        has_cashback = any(term in earning_text for term in [
            "cashback",
            "cash back",
            "cash-back",
        ])

        has_discount = any(term in earning_text for term in [
            "instant savings",
            "instant discount",
            "automatic discount",
            "discounts are applied",
            "product discounts",
        ])

        has_promotional_rewards = any(term in earning_text for term in [
            "b rewards",
            "promotional reward",
            "promotional rewards",
            "reward codes",
            "single-use codes",
        ])

        has_points = any(term in earning_text for term in [
            "points",
            "point balance",
            "points balance",
        ])

        has_miles = any(term in earning_text for term in [
            "airline miles",
            "travel miles",
            "miles",
        ])

        if has_promotional_rewards:
            reward_type = "promotional_rewards"

        elif has_cashback and has_discount:
            reward_type = "mixed_rewards"

        elif has_cashback:
            reward_type = "cashback"

        elif has_discount:
            reward_type = "automatic_discount"

        elif has_miles:
            reward_type = "travel_miles"

        elif has_points:
            reward_type = "points"

        else:
            reward_type = "unclassified"

    # Identify conditional earning and redemption.

    conditional_terms = [
        "selected products",
        "selected promotions",
        "specific promotions",
        "offer-specific",
        "qualifying products",
        "qualifying spend",
        "minimum spend",
        "promotion-specific",
        "eligible offers",
        "promotional offers",
        "individual promotions",
        "product conditions",
        "participating partners",
        "participating sites",
        "tier-dependent",
        "personalised goals",
        "personalised vouchers",
    ]

    earning_details = str(
        earning.get("qualifying_spend", "")
    ).lower()

    earning_notes = str(
        earning.get("notes", "")
    ).lower()

    restrictions = programme.get("restrictions", [])

    if isinstance(restrictions, list):
        restriction_text = " ".join(
            str(item).lower()
            for item in restrictions
        )
    else:
        restriction_text = str(restrictions).lower()

    condition_text = " ".join([
        earning_text,
        earning_details,
        earning_notes,
        redemption_text,
        restriction_text,
    ])

    is_conditional = any(
        term in condition_text
        for term in conditional_terms
    )

    return {
        "reward_type": reward_type,
        "offer_conditions": (
            "conditional"
            if is_conditional
            else "not_established"
        ),
    }


# ==================================================
# 5. PROGRAMME CLASSIFICATION
# ==================================================

def classify_programme(
    programme: dict,
    purchase_category: str,
) -> dict[str, Any]:

    category_match, category_match_type = (
        match_programme_category(
            programme,
            purchase_category,
        )
    )

    earning_status = get_field_status(programme, "earning")
    redemption_status = get_field_status(programme, "redemption")

    reward_info = classify_reward_type(programme)

    base_result = {
        "programme_id": programme.get("programme_id"),
        "name": programme.get("name"),
        "programme_categories": sorted(
            get_programme_categories(programme)
        ),
        "category_match": category_match,
        "category_match_type": category_match_type,
        "earning_status": earning_status,
        "redemption_status": redemption_status,
        "reward_type": reward_info["reward_type"],
        "offer_conditions": reward_info["offer_conditions"],
        "verified_value": None,
    }

    if not category_match:
        return {
            **base_result,
            "recommendation_status": "not_relevant",
            "reason": (
                "The programme does not have an explicit "
                "matching purchase category."
            ),
        }

    earning_verified = is_verified(earning_status)
    redemption_verified = is_verified(redemption_status)

    if earning_verified and redemption_verified:

        recommendation_status = "verified_mechanics"

        reason = (
            "Both earning and redemption mechanics are "
            "recorded as verified. Customer-specific "
            "eligibility and offer conditions may still apply."
        )

    elif earning_verified:

        recommendation_status = (
            "earning_verified_redemption_uncertain"
        )

        reason = (
            "Earning mechanics are recorded as verified, "
            "but redemption is not fully verified. "
            "A guaranteed spendable reward value cannot "
            "be calculated."
        )

    else:

        recommendation_status = "insufficient_verification"

        reason = (
            "Earning information is incomplete or unverified. "
            "The programme may be relevant, but its reward "
            "mechanics cannot be presented as confirmed."
        )

    return {
        **base_result,
        "recommendation_status": recommendation_status,
        "reason": reason,
    }


# ==================================================
# 6. RECOMMENDATION RANKING
# ==================================================

STATUS_RANK = {
    "verified_mechanics": 0,
    "earning_verified_redemption_uncertain": 1,
    "insufficient_verification": 2,
    "not_relevant": 3,
}


def recommendation_sort_key(item: dict) -> tuple:

    return (
        not item["in_customer_wallet"],
        STATUS_RANK.get(
            item["recommendation_status"],
            99,
        ),
        item["name"].lower(),
    )


# ==================================================
# 7. MAIN RECOMMENDATION ENGINE
# ==================================================

def recommend_programmes(
    knowledge_base: dict,
    purchase_category: str,
    wallet: list[dict] | None = None,
) -> dict[str, Any]:

    if not isinstance(knowledge_base, dict):
        raise ValueError("Invalid RewardZA knowledge base.")

    if (
        not isinstance(purchase_category, str)
        or not purchase_category.strip()
    ):
        raise ValueError("A purchase category is required.")

    programmes = knowledge_base.get("programmes", [])

    if not isinstance(programmes, list):
        raise ValueError("Invalid programme list.")

    wallet = wallet if isinstance(wallet, list) else []

    wallet_names = {
        str(account.get("programme", "")).strip().lower()
        for account in wallet
        if isinstance(account, dict)
        and account.get("programme")
    }

    results = []

    for programme in programmes:

        if not isinstance(programme, dict):
            continue

        if str(programme.get("status", "")).lower() != "active":
            continue

        result = classify_programme(
            programme,
            purchase_category,
        )

        result["in_customer_wallet"] = (
            str(result.get("name", "")).strip().lower()
            in wallet_names
        )

        results.append(result)

    matching = [
        item for item in results
        if item["category_match"]
    ]

    matching.sort(key=recommendation_sort_key)

    reward_type_counts = {}

    for item in matching:

        reward_type = item["reward_type"]

        reward_type_counts[reward_type] = (
            reward_type_counts.get(reward_type, 0) + 1
        )

    verified_count = sum(
        1 for item in matching
        if item["recommendation_status"] == "verified_mechanics"
    )

    return {
        "engine_version": "3.2",
        "purchase_category": normalise_category(
            purchase_category
        ),
        "wallet_programmes_considered": len(wallet_names),
        "matching_programmes": len(matching),
        "verified_mechanics_count": verified_count,
        "reward_type_counts": reward_type_counts,
        "recommendations": matching,
        "policy": (
            "Only explicit programme categories are matched. "
            "Generic categories are not expanded into unrelated "
            "purchase categories. Unverified earning or redemption "
            "mechanics are not presented as confirmed. No unverified "
            "rand values, point conversions or customer-specific "
            "eligibility claims are calculated."
        ),
    }
