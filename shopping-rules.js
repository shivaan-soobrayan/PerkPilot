
/* ==========================================
   PERKPILOT 4.0
   GROCERY & SHOPPING REWARDS ENGINE
   ========================================== */

const PerkPilotShopping = (() => {
    "use strict";

    const sources = {
        clicks:
            "https://help.clicks.co.za/support/solutions/articles/80000769883-how-many-points-equal-how-many-rands-",

        picknpay:
            "https://www.picknpay-ir.co.za/media/pick-n-pay-smart-shoppers-sit-on-r250-million-in-their-wallets",

        checkers:
            "https://www.checkers.co.za/"
    };

    function identifyProgramme(name) {
        const text = String(name || "")
            .toLowerCase()
            .trim();

        if (text.includes("clicks")) {
            return "clicks";
        }

        if (
            text.includes("smart shopper") ||
            text.includes("pick n pay") ||
            text.includes("pick 'n pay")
        ) {
            return "picknpay";
        }

        if (
            text.includes("checkers") ||
            text.includes("xtra savings")
        ) {
            return "checkers";
        }

        return null;
    }

    function evaluateAccount(account) {

        if (!account || !account.programme) {
            return null;
        }

        const type =
            identifyProgramme(account.programme);

        const balance = Number(account.points);

        if (
            !Number.isFinite(balance) ||
            balance < 0
        ) {
            return null;
        }

        // CLICKS CLUBCARD
        if (type === "clicks") {

            const estimatedRandValue =
                balance / 10;

            const qualificationThreshold = 50;

            return {
                programme: account.programme,

                type: "cashback-conversion",

                enteredBalance: balance,

                estimatedRandValue,

                minimumQualifyingPoints:
                    qualificationThreshold,

                meetsQualificationThreshold:
                    balance >= qualificationThreshold,

                pointsMissing:
                    Math.max(
                        0,
                        qualificationThreshold - balance
                    ),

                rewards: [
                    {
                        name: "ClubCard Cashback",

                        status:
                            "Points must first be converted into cashback before redemption."
                    }
                ],

                importantNotes: [
                    "10 points equal R1 in cashback value.",
                    "Points are converted during qualifying monthly processing.",
                    "A minimum of 50 qualifying points is required.",
                    "The entered balance is not proof of available cashback.",
                    "Check your official ClubCard cashback balance before spending."
                ],

                source: sources.clicks
            };
        }

        // PICK N PAY SMART SHOPPER
        if (type === "picknpay") {

            return {
                programme: account.programme,

                type: "redeemable-points",

                enteredBalance: balance,

                rewards: [
                    {
                        name:
                            "Smart Shopper Grocery Rewards",

                        status:
                            "Check the current redeemable value of your points through Pick n Pay."
                    }
                ],

                importantNotes: [
                    "Your Smart Shopper card must be registered to redeem points.",
                    "Points can be used on qualifying purchases.",
                    "Your entered balance is not verified with Pick n Pay.",
                    "Exact redemption value and available partner offers must be confirmed with the provider."
                ],

                source: sources.picknpay
            };
        }

        // CHECKERS XTRA SAVINGS
        if (type === "checkers") {

            return {
                programme: account.programme,

                type: "membership-discount",

                enteredBalance: balance,

                rewards: [
                    {
                        name:
                            "Xtra Savings Member Discounts",

                        status:
                            "Check qualifying products and current member prices."
                    }
                ],

                importantNotes: [
                    "Xtra Savings is primarily a card-linked discount programme.",
                    "An entered points balance does not represent redeemable rewards.",
                    "Savings depend on qualifying offers, products and dates.",
                    "PerkPilot does not automatically retrieve live Checkers prices."
                ],

                source: sources.checkers
            };
        }

        return null;
    }

    function evaluateWallet(accounts) {

        if (!Array.isArray(accounts)) {
            return [];
        }

        return accounts
            .map(evaluateAccount)
            .filter(Boolean);
    }

    return {
        identifyProgramme,
        evaluateAccount,
        evaluateWallet,
        sources
    };

})();
