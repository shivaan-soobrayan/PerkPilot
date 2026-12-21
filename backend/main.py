
# ==================================================
# REWARDZA AI
# South African Loyalty Rewards Platform
# FastAPI Backend | Version 2.7.1
# Powered by Groq + OpenAI GPT-OSS
# ==================================================

import json
import logging
import os
import re
from pathlib import Path
from typing import Annotated, Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from groq import Groq
from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)

from recommendations import recommend_programmes
from explanation_engine import (
    VERSION as EXPLANATION_ENGINE_VERSION,
    build_recommendation_explanation,
)


# ==================================================
# 01. ENVIRONMENT CONFIGURATION
# ==================================================

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env", override=False)

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO").upper())
logger = logging.getLogger("rewardza")

MODEL_NAME = os.getenv(
    "GROQ_MODEL",
    "openai/gpt-oss-120b",
).strip()

MAX_HISTORY = 8
MAX_MESSAGE_LENGTH = 6000
MAX_OUTPUT_TOKENS = 1200

KNOWLEDGE_BASE_PATH = BASE_DIR / "data" / "loyalty_programmes.json"


# ==================================================
# 02. LOAD PHASE 1 KNOWLEDGE BASE
# ==================================================

def load_knowledge_base() -> dict | None:
    try:
        with KNOWLEDGE_BASE_PATH.open("r", encoding="utf-8") as file:
            knowledge = json.load(file)

        programmes = knowledge.get("programmes")

        if not isinstance(programmes, list) or not programmes:
            raise ValueError("The knowledge base has no programme records.")

        actual_count = len(programmes)
        declared_count = knowledge.get("count")

        if declared_count != actual_count:
            logger.warning(
                "Knowledge base count mismatch: declared=%s actual=%s",
                declared_count,
                actual_count,
            )

        required_fields = {"programme_id", "name", "status"}

        for index, programme in enumerate(programmes):
            if not isinstance(programme, dict):
                raise ValueError(
                    f"Programme record {index} is not an object."
                )

            missing = required_fields - programme.keys()

            if missing:
                raise ValueError(
                    f"Programme record {index} is missing: "
                    f"{', '.join(sorted(missing))}"
                )

        logger.info(
            "Loaded %s RewardZA programme records from %s",
            actual_count,
            KNOWLEDGE_BASE_PATH,
        )

        return knowledge

    except FileNotFoundError:
        logger.error("Knowledge base not found: %s", KNOWLEDGE_BASE_PATH)

    except (json.JSONDecodeError, OSError, ValueError, TypeError) as error:
        logger.exception("Could not load knowledge base: %s", error)

    return None


KNOWLEDGE_BASE = load_knowledge_base()


def build_knowledge_reference(knowledge: dict) -> str:
    return json.dumps(
        knowledge,
        ensure_ascii=False,
        separators=(",", ":"),
    )


# ==================================================
# 03. APPLICATION CONFIGURATION
# ==================================================

app = FastAPI(
    title="RewardZA AI",
    description="AI loyalty rewards advisor for South African consumers.",
    version="2.7.1",
)


# ==================================================
# 04. CROSS-ORIGIN SECURITY
# ==================================================

allowed_origins = [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "https://shivaan-soobrayan.github.io",
]

extra_origins = os.getenv("REWARDZA_ALLOWED_ORIGINS", "")

for origin in extra_origins.split(","):
    origin = origin.strip().rstrip("/")

    if (
        origin
        and origin not in {"*", "null"}
        and origin not in allowed_origins
    ):
        allowed_origins.append(origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
    allow_credentials=False,
)


# ==================================================
# 05. AI SYSTEM INSTRUCTIONS
# ==================================================

SYSTEM_PROMPT = """
You are Ask RewardZA, an independent South African loyalty rewards advisor.

Your purpose is to help South Africans understand, compare and use loyalty
programme benefits accurately.

The Phase 1 knowledge base is your primary reference. It is a curated snapshot,
not a live connection to provider systems, customer accounts or promotions.

CORE RULES

1. Use only facts supported by the supplied knowledge base or facts explicitly
   provided by the user. Never invent missing details.

2. Pay attention to field_status, confidence and notes.
   - "verified" or "verified_general": state the recorded fact with suitable
     qualification.
   - "partial", "not_verified", missing, null or unclear: say the detail is
     not verified in the current RewardZA reference.
   - "verified_offer_based": explain that terms vary by individual offer.
   - "verified_in_existing_dataset": information is recorded in the database
     but must not automatically be presented as independently or currently
     verified.

3. Never treat an unverified field as a confirmed programme rule.

4. Never invent points-to-rand conversions, expiry dates, fees, thresholds,
   partner retailers, eligibility or redemption rules.

5. Never assume two programmes have the same mechanics.

6. Do not claim to have checked a live website, app, customer account or
   promotion. The knowledge base is not live.

7. For current promotions, explain that live availability is not provided.
   Direct users to the provider's official app, website or store.

8. Do not claim that a programme's data is complete merely because it appears
   in the database.

9. If a question depends on missing information, say exactly what is missing.

10. Do not recommend unnecessary spending just to reach a reward tier.

CALCULATIONS

Only calculate a reward value when the exact applicable conversion rate,
qualifying balance and relevant conditions are present and verified.

Show the formula where appropriate.

Distinguish cash, cashback, store credit, vouchers, discounts, points and miles.

Never present a voucher or discount as cash.

COMPARISONS

Compare only facts supported for each programme.

If programme information is missing, explain that the comparison is incomplete.
Do not rank programmes using guesses.

SOUTH AFRICAN CONTEXT

Use friendly, clear South African English and ZAR (R).

PRIVACY

Never request passwords, OTPs, full identity numbers, card security codes or
banking login details.

Never claim to access, modify, transfer or redeem a user's actual account.

SOURCE TRANSPARENCY

Identify the relevant official source title or URL when available.

Do not invent sources or claim that a source verifies a field it does not cover.

A short accurate answer is better than a detailed fabricated answer.
"""


# ==================================================
# 06. REQUEST AND RESPONSE MODELS
# ==================================================

MessageText = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=MAX_MESSAGE_LENGTH,
    ),
]


class ChatTurn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant"]
    content: MessageText


class ChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: MessageText

    history: list[ChatTurn] = Field(
        default_factory=list,
        max_length=MAX_HISTORY,
    )

    @model_validator(mode="after")
    def validate_history(self):
        if len(self.history) % 2:
            raise ValueError(
                "History must contain complete user/assistant pairs."
            )

        for index, turn in enumerate(self.history):
            expected_role = "user" if index % 2 == 0 else "assistant"

            if turn.role != expected_role:
                raise ValueError(
                    "History must alternate user and assistant messages."
                )

        return self


class ChatResponse(BaseModel):
    reply: str


class RecommendationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    category: Annotated[
        str,
        StringConstraints(
            strip_whitespace=True,
            min_length=1,
            max_length=80,
        ),
    ]


# ==================================================
# 07. CLICKS CLUBCARD SAFETY GUARD
# ==================================================

def is_clicks_redemption_question(message: str) -> bool:
    """
    Identify Clicks ClubCard questions involving points, cashback,
    redemption, spending or purchase eligibility.
    """

    text = message.lower()

    mentions_clicks = bool(
        re.search(r"\bclicks\b|\bclub\s?card\b", text)
    )

    redemption_terms = (
        "cashback",
        "cash back",
        "redeem",
        "redemption",
        "points",
        "prescription",
        "promotional",
        "discounted",
        "store credit",
        "spend",
        "purchase",
        "eligible",
        "eligibility",
        "conversion",
    )

    asks_about_redemption = any(
        term in text for term in redemption_terms
    )

    return mentions_clicks and asks_about_redemption


def build_clicks_safe_answer() -> str:
    """
    Conservative deterministic response.

    Bypasses Groq to prevent unsupported Clicks redemption guarantees.
    """

    return """
## Clicks ClubCard — RewardZA reference

I can identify some information recorded in the current RewardZA dataset,
but the redemption information is only partially verified.

### What the dataset records

| Item | Recorded information | Important qualification |
|---|---|---|
| Points conversion | 10 points = R1 | Recorded in the dataset; this alone does not establish a guaranteed payout |
| Qualification threshold | At least 50 points in the qualification period | The applicable qualification and payout conditions still matter |
| Cashback | Cashback is described as being loaded to the ClubCard | The dataset does not fully establish all redemption conditions |

### What this means for 1,000 points

The dataset records a conversion figure that would mathematically correspond
to R100:

1,000 points ÷ 10 points per rand = R100.

However, **RewardZA cannot confirm that 1,000 points automatically guarantee
R100 of payable or spendable cashback.**

The recorded conversion figure must not be confused with confirmation that
a particular balance qualifies for a payout.

### What is not verified

The current RewardZA reference does not establish whether cashback can be
used to pay for:

- Prescription products.
- Promotional or discounted products.
- Every product or transaction at Clicks.
- Any other specific product category.

It also does not establish that exclusions relating to earning points
automatically apply to cashback redemption.

### Safe conclusion

The conversion figure and qualification threshold are recorded in the
RewardZA dataset, but the redemption information is partial.

Do not assume that R100 is guaranteed or that cashback can be spent on
every Clicks purchase.

For a definitive answer, check the latest Clicks ClubCard terms or contact
Clicks directly. RewardZA has not verified those specific redemption rules.
""".strip()


# ==================================================
# 08. VODABUCKS EXPIRY SAFETY GUARD
# ==================================================

def is_vodabucks_expiry_question(message: str) -> bool:
    """
    Identify VodaBucks questions about expiry, validity and banking.
    """

    text = message.lower()

    mentions_vodabucks = bool(
        re.search(
            r"\bvoda\s?bucks\b|\bvodabucks\b",
            text,
        )
    )

    expiry_terms = (
        "expir",
        "valid",
        "12 month",
        "12-month",
        "bank",
        "banked",
        "banking",
        "midnight",
        "expiry date",
        "same date",
        "same expiry",
        "expiry period",
    )

    asks_about_expiry = any(
        term in text for term in expiry_terms
    )

    return mentions_vodabucks and asks_about_expiry


def build_vodabucks_safe_answer() -> str:
    """
    Conservative deterministic VodaBucks expiry response.
    """

    return """
## VodaBucks expiry — RewardZA reference

According to the current RewardZA Phase 1 knowledge base:

### What is recorded

- VodaBucks are valid for **12 months after banking**.
- The weekly earning cycle runs from **Saturday to Friday**.
- Weekly Bucks must be banked by **Friday midnight**.

### When does the 12-month validity period start?

The recorded rule links the 12-month validity period to banking.

However, the current RewardZA reference does not specify the exact
timestamp at which the validity period begins after banking.

### Do all your VodaBucks have the same expiry date?

I cannot guarantee that all your Bucks share the same expiry date.

The current reference does not establish whether separate weekly
banking batches receive separate expiry dates or whether balances
banked in the same weekly cycle share one expiry date.

### What should you do?

For your actual balance, check your VodaBucks account or contact
Vodacom for confirmation of the applicable expiry information.

**Safe conclusion:** The general 12-month-after-banking rule is recorded.
The exact expiry dates for your individual Bucks, and whether all
your Bucks share one expiry date, are not established by the
current RewardZA reference.
""".strip()


# ==================================================
# 09. HEALTH CHECK
# ==================================================

@app.get("/health")
def health():
    api_key = os.getenv("GROQ_API_KEY", "").strip()

    programme_count = (
        len(KNOWLEDGE_BASE.get("programmes", []))
        if KNOWLEDGE_BASE
        else 0
    )

    return {
        "status": "online",
        "application": "RewardZA AI",
        "version": app.version,
        "provider": "Groq",
        "model": MODEL_NAME,
        "ai_configured": bool(api_key),
        "knowledge_base_loaded": KNOWLEDGE_BASE is not None,
        "knowledge_base_programmes": programme_count,
        "clicks_redemption_guard": True,
        "vodabucks_expiry_guard": True,
        "recommendation_engine": True,
        "explanation_engine": True,
        "explanation_engine_version": EXPLANATION_ENGINE_VERSION,
    }


# ==================================================
# 10. RECOMMENDATIONS ENDPOINT
# ==================================================

@app.post("/recommendations")
def get_recommendations(request: RecommendationRequest):
    """
    Return loyalty programme recommendations for a purchase category.

    Uses the local RewardZA knowledge base, recommendation engine
    and explanation engine.

    Does not access customer accounts or live provider systems.
    """

    if KNOWLEDGE_BASE is None:
        raise HTTPException(
            status_code=503,
            detail=(
                "RewardZA's loyalty knowledge base is missing or invalid."
            ),
        )

    try:
        result = recommend_programmes(
            KNOWLEDGE_BASE,
            request.category,
        )

        programme_lookup = {
            programme["programme_id"]: programme
            for programme in KNOWLEDGE_BASE.get("programmes", [])
            if (
                isinstance(programme, dict)
                and programme.get("programme_id")
            )
        }

        explained_recommendations = []

        for recommendation in result.get("recommendations", []):

            programme_id = recommendation.get("programme_id")

            programme = programme_lookup.get(programme_id)

            if programme is None:
                logger.warning(
                    "Recommendation references unknown programme: %s",
                    programme_id,
                )
                continue

            # Explanation Engine 1.2:
            # Pass the exact category selected by the customer.
            explanation = build_recommendation_explanation(
                programme,
                recommendation,
                purchase_category=request.category,
            )

            explained_recommendations.append({
                **recommendation,
                "explanation": explanation,
            })

        logger.info(
            "Generated %s recommendations for category '%s'.",
            len(explained_recommendations),
            request.category,
        )

        return {
            **{
                key: value
                for key, value in result.items()
                if key != "recommendations"
            },
            "recommendations": explained_recommendations,
        }

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from None

    except Exception:
        logger.exception(
            "Recommendation request failed for category '%s'.",
            request.category,
        )

        raise HTTPException(
            status_code=500,
            detail="Could not generate recommendations.",
        ) from None


# ==================================================
# 11. CHAT ENDPOINT
# ==================================================

@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):

    if KNOWLEDGE_BASE is None:
        raise HTTPException(
            status_code=503,
            detail=(
                "RewardZA's loyalty knowledge base is missing or invalid. "
                "Please check backend/data/loyalty_programmes.json."
            ),
        )

    # Deterministic Clicks safeguard.
    if is_clicks_redemption_question(request.message):
        logger.info("Clicks ClubCard redemption safeguard activated.")

        return ChatResponse(
            reply=build_clicks_safe_answer()
        )

    # Deterministic VodaBucks expiry safeguard.
    if is_vodabucks_expiry_question(request.message):
        logger.info("VodaBucks expiry safeguard activated.")

        return ChatResponse(
            reply=build_vodabucks_safe_answer()
        )

    api_key = os.getenv("GROQ_API_KEY", "").strip()

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Groq AI service is not configured.",
        )

    if not MODEL_NAME:
        raise HTTPException(
            status_code=503,
            detail="AI model is not configured.",
        )

    knowledge_reference = build_knowledge_reference(KNOWLEDGE_BASE)

    system_message = (
        SYSTEM_PROMPT
        + "\n\n"
        + "PHASE 1 LOYALTY KNOWLEDGE BASE (JSON):\n"
        + knowledge_reference
    )

    messages = [
        {
            "role": "system",
            "content": system_message,
        }
    ]

    for turn in request.history:
        messages.append({
            "role": turn.role,
            "content": turn.content,
        })

    messages.append({
        "role": "user",
        "content": request.message,
    })

    client = None

    try:
        client = Groq(
            api_key=api_key,
            timeout=60.0,
            max_retries=1,
        )

        response = client.chat.completions.create(
            model=MODEL_NAME,
            messages=messages,
            max_completion_tokens=MAX_OUTPUT_TOKENS,
            reasoning_effort="low",
        )

        reply = (
            response.choices[0].message.content or ""
        ).strip()

        if not reply:
            logger.warning("Groq returned an empty response.")

            raise HTTPException(
                status_code=502,
                detail=(
                    "AI could not generate a response. "
                    "Please try again."
                ),
            )

        return ChatResponse(reply=reply)

    except HTTPException:
        raise

    except Exception as error:
        logger.warning(
            "RewardZA Groq request failed (%s).",
            type(error).__name__,
        )

        raise HTTPException(
            status_code=502,
            detail="AI service unavailable. Please try again later.",
        ) from None

    finally:
        if client is not None:
            try:
                client.close()

            except Exception as error:
                logger.warning(
                    "Groq client cleanup failed (%s).",
                    type(error).__name__,
                )


# ==================================================
# END OF REWARDZA AI BACKEND
# VERSION 2.7.1
# ==================================================
