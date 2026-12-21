import json
import shutil
from pathlib import Path
from datetime import datetime

# ==================================================
# REWARDZA — Programme Database Expansion
# Phase 1 | Batch 1
# ==================================================

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data" / "loyalty_programmes.json"

TODAY = datetime.now().date().isoformat()


def create_programme(
    programme_id,
    name,
    operator,
    category,
    membership,
    earning,
    redemption,
    expiry,
    restrictions,
    source_url,
    source_title,
    field_status,
    notes
):
    return {
        "programme_id": programme_id,
        "name": name,
        "operator": operator,
        "category": category,
        "status": "active",
        "membership": membership,
        "earning": earning,
        "redemption": redemption,
        "expiry": expiry,
        "restrictions": restrictions,
        "sources": [
            {
                "title": source_title,
                "url": source_url,
                "type": "official_programme_page"
            }
        ],
        "field_status": field_status,
        "verified_at": TODAY,
        "confidence": "medium",
        "notes": notes
    }


NEW_PROGRAMMES = [

    # ==========================================
    # 1. KFC REWARDS
    # ==========================================

    create_programme(
        programme_id="kfc_rewards",
        name="KFC Rewards",
        operator="KFC South Africa",
        category=["fast_food", "restaurants", "food"],

        membership={
            "fee": "free",
            "eligibility": "not_verified",
            "join_method": "KFC App"
        },

        earning={
            "mechanism": (
                "Complete eligible monthly missions "
                "in the KFC App to unlock rewards."
            ),
            "rate": "Mission-specific",
            "qualifying_spend": "Offer-specific"
        },

        redemption={
            "mechanism": (
                "Claim unlocked rewards through the app. "
                "Some rewards can be shared or donated."
            ),
            "conversion_rate": "not_verified"
        },

        expiry={
            "rule": "Check individual reward conditions."
        },

        restrictions=[
            "Monthly missions have specific requirements.",
            "Rewards depend on the available offer.",
            "Do not assume a universal cashback rate."
        ],

        source_url="https://order.kfc.co.za/loyalty-rewards",
        source_title="KFC Rewards Official",
        field_status={
            "earning": "verified_general",
            "redemption": "partial",
            "expiry": "not_verified"
        },
        notes="Mission-based loyalty programme."
    ),

    # ==========================================
    # 2. WIMPY REWARDS
    # ==========================================

    create_programme(
        programme_id="wimpy_rewards",
        name="Wimpy Rewards",
        operator="Wimpy South Africa",
        category=["restaurants", "family_dining"],

        membership={
            "fee": "free",
            "eligibility": "18 years or older and resident in SA",
            "join_method": "Wimpy Rewards App"
        },

        earning={
            "mechanism": (
                "Earn Wimpy Coins on qualifying purchases "
                "by scanning the till slip QR code."
            ),
            "rate": "not_verified",
            "qualifying_spend": "Qualifying restaurant purchases"
        },

        redemption={
            "mechanism": (
                "Use accumulated Coins to pay partially "
                "or fully for eligible in-store bills."
            ),
            "conversion_rate": "not_verified"
        },

        expiry={
            "rule": "not_verified"
        },

        restrictions=[
            "Scan the bill within 15 minutes.",
            "Delivery orders do not earn Coins.",
            "Maximum three earning transactions per day.",
            "Registration and phone verification required."
        ],

        source_url="https://wimpy.co.za/terms-and-conditions/",
        source_title="Wimpy Rewards Terms",
        field_status={
            "earning": "verified_general",
            "redemption": "verified_general",
            "expiry": "not_verified"
        },
        notes="App-based loyalty coin programme."
    ),

    # ==========================================
    # 3. KAUAI REWARDS
    # ==========================================

    create_programme(
        programme_id="kauai_rewards",
        name="Kauai Rewards",
        operator="Kauai South Africa",
        category=["restaurants", "healthy_food", "food"],

        membership={
            "fee": "not_verified",
            "eligibility": "not_verified",
            "join_method": "Kauai App"
        },

        earning={
            "mechanism": (
                "Earn loyalty wallet cashback and "
                "tier-status points on eligible app purchases."
            ),
            "rate": "2% cashback on qualifying app spend",
            "points_rate": "1 loyalty point per R1 qualifying spend"
        },

        redemption={
            "mechanism": (
                "Use eligible loyalty wallet cashback "
                "and vouchers through the Kauai App."
            ),
            "conversion_rate": "Cashback credited to wallet"
        },

        expiry={
            "rule": (
                "Official terms state earned loyalty wallet "
                "cashback does not expire. Other vouchers "
                "and gift cards have separate rules."
            )
        },

        restrictions=[
            "Subscription purchases do not earn cashback.",
            "Gift card transactions have earning exclusions.",
            "Tier-status points are not payment currency.",
            "Delivery fees do not earn loyalty points."
        ],

        source_url="https://kauai.co.za/app-terms-and-conditions/",
        source_title="Kauai App Terms and Conditions",
        field_status={
            "earning": "verified",
            "redemption": "verified_general",
            "expiry": "verified"
        },
        notes="Keep wallet cashback separate from tier points."
    ),

    # ==========================================
    # 4. VIDA E CAFFE
    # ==========================================

    create_programme(
        programme_id="vida_loyalty",
        name="vida e caffè Loyalty",
        operator="vida e caffè",
        category=["coffee", "cafes", "food", "restaurants"],

        membership={
            "fee": "not_verified",
            "eligibility": "not_verified",
            "join_method": "vida e caffè App"
        },

        earning={
            "mechanism": (
                "Earn loyalty cashback when transacting "
                "using the app or scanning it with payment."
            ),
            "rate": "5% cashback according to official app page",
            "qualifying_spend": "Eligible transactions"
        },

        redemption={
            "mechanism": (
                "Use accumulated loyalty balance "
                "towards eligible purchases."
            ),
            "conversion_rate": "not_verified"
        },

        expiry={
            "rule": "not_verified"
        },

        restrictions=[
            "Use the app to identify the transaction.",
            "Individual vouchers have their own conditions.",
            "Do not assume old physical card points transfer."
        ],

        source_url="https://vidaecaffe.com/the-vida-app/launch/",
        source_title="vida e caffè Official App",
        field_status={
            "earning": "verified_general",
            "redemption": "partial",
            "expiry": "not_verified"
        },
        notes="App-based loyalty cashback programme."
    )
]


def main():
    if not DATA_FILE.exists():
        print("ERROR: Database file not found.")
        return

    with DATA_FILE.open("r", encoding="utf-8") as file:
        data = json.load(file)

    programmes = data["programmes"]

    existing_ids = {
        programme["programme_id"]
        for programme in programmes
    }

    # Create backup before modifying anything
    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")

    backup_file = DATA_FILE.with_name(
        f"loyalty_programmes.backup-{timestamp}.json"
    )

    shutil.copy2(DATA_FILE, backup_file)

    added = 0
    skipped = 0

    for programme in NEW_PROGRAMMES:

        programme_id = programme["programme_id"]

        if programme_id in existing_ids:
            print(f"SKIPPED: {programme['name']}")
            skipped += 1
            continue

        programmes.append(programme)
        existing_ids.add(programme_id)

        print(f"ADDED: {programme['name']}")
        added += 1

    data["count"] = len(programmes)

    with DATA_FILE.open("w", encoding="utf-8") as file:
        json.dump(
            data,
            file,
            indent=2,
            ensure_ascii=False
        )

    print()
    print("====================================")
    print("REWARDZA DATABASE EXPANSION COMPLETE")
    print("====================================")
    print(f"New programmes: {added}")
    print(f"Duplicates skipped: {skipped}")
    print(f"Total programmes: {data['count']}")
    print(f"Backup: {backup_file.name}")


if __name__ == "__main__":
    main()