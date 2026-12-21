import json
from pathlib import Path

path = Path("data/loyalty_programmes.json")
data = json.loads(path.read_text(encoding="utf-8"))

programmes = data["programmes"]

if any(p.get("programme_id") == "boxer_rewards_club" for p in programmes):
    print("Boxer Rewards Club already exists. No changes made.")
    raise SystemExit(0)

boxer = {
    "programme_id": "boxer_rewards_club",
    "name": "Boxer Rewards Club",
    "operator": "Boxer Superstores",
    "brands": ["Boxer Superstores", "Boxer Liquors", "Boxer Build"],
    "category": ["groceries"],
    "status": "active",
    "membership": {
        "fee": "not_verified",
        "eligibility": "Members must be over 18 and have valid identification, a passport, or proof of South African residency.",
        "join_method": "Registration through the Boxer Mobile App, USSD, WhatsApp account, or in-store kiosk/POS. Card activation through the app is required to earn B Rewards."
    },
    "earning": {
        "mechanism": "B Rewards are earned through selected Boxer promotions. Members must identify with their physical or digital Boxer Rewards Club Card before payment.",
        "rate": "Promotional material states 1 B Reward = R1. This applies to qualifying B Rewards and must not be treated as a universal cash balance or guaranteed earning rate.",
        "qualifying_spend": "Promotion-specific. Some offers require particular products or minimum qualifying spend.",
        "notes": "Rewards are linked to specific advertised products and promotions. Boxer may exclude products or promotions from earning rewards."
    },
    "redemption": {
        "mechanism": "B Rewards are redeemed through eligible Boxer promotions as single-use codes. They cannot be redeemed for cash.",
        "conversion_rate": "1 B Reward = R1 as stated in official promotional material; actual use is subject to the applicable promotion.",
        "cash_conversion": "not_permitted"
    },
    "expiry": {
        "rule": "Each B Reward has an individual predetermined expiry date displayed in the Boxer App and on the till slip."
    },
    "restrictions": [
        "Valid for use at Boxer Superstores outlets in South Africa.",
        "The member must present their physical or digital card before payment to earn rewards.",
        "B Rewards are single-use and cannot be redeemed for cash.",
        "Tobacco and related products, pharmaceutical products, baby formula for ages 0-36 months, prepaid airtime and data, eCoupons, and third-party services/payments are excluded from earning B Rewards or discounts under the programme terms.",
        "Specific promotions may have product, minimum-spend, availability, and expiry conditions.",
        "No substitutions are provided when a product linked to a B Reward promotion is out of stock."
    ],
    "sources": [
        {
            "title": "Boxer Rewards Club Card Programme - Official Terms and Conditions",
            "url": "https://www.boxer.co.za/storage/web/source/POPIA/BOXER%20REWARDS%20CLUB%20CARD%20PROGRAM.pdf?_t=1727020875",
            "type": "official_terms"
        },
        {
            "title": "Boxer Official Promotional Material - 1 B Reward = 1 Rand",
            "url": "https://www.boxer.co.za/storage/web/source/2026/SD%20Weekly%20Winners/SD%202026%20WEEK%201.pdf?_t=1768573594",
            "type": "official_promotion"
        }
    ],
    "field_status": {
        "earning": "partial",
        "redemption": "partial",
        "expiry": "verified"
    },
    "verified_at": "2026-12-21",
    "confidence": "medium",
    "notes": "The R1 promotional value must not be presented as cash or as a universal guaranteed reward. Check individual promotion terms and expiry dates."
}

programmes.append(boxer)
path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

print("SUCCESS: Boxer Rewards Club added.")
print("TOTAL PROGRAMMES:", len(programmes))
print("LAST PROGRAMME:", programmes[-1]["name"])
