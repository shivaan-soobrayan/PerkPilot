
/* ==========================================
   PERKPILOT 4.0
   GROCERY & SHOPPING REWARDS INTERFACE
   ========================================== */

(() => {
    "use strict";

    const goalForm =
        document.getElementById("walletGoalForm");

    const suggestions =
        document.getElementById("walletSuggestions");

    const goalSelect =
        document.getElementById("walletGoal");

    if (
        !goalForm ||
        !suggestions ||
        !goalSelect ||
        typeof PerkPilotWallet === "undefined" ||
        typeof PerkPilotShopping === "undefined"
    ) {
        console.warn(
            "Shopping rewards interface unavailable."
        );
        return;
    }

    // =====================================
    // SHOPPING INTERFACE STYLING
    // =====================================

    const style = document.createElement("style");

    style.textContent = `
        #wallet .shopping-breakdown {
            margin-top: 25px;
            padding: 24px;
            border-radius: 18px;
            border: 1px solid #75c9ff70;
            background: linear-gradient(
                135deg,
                #112237,
                #19172f
            );
            color: #fff;
        }

        #wallet .shopping-breakdown h3 {
            color: #fff;
            font-size: 22px;
            margin-bottom: 12px;
        }

        #wallet .shopping-programme {
            margin-top: 20px;
            padding-top: 18px;
            border-top: 1px solid #ffffff30;
        }

        #wallet .shopping-programme h4 {
            color: #a9deff;
            font-size: 18px;
            margin-bottom: 10px;
        }

        #wallet .shopping-reward {
            background: #ffffff0c;
            border: 1px solid #ffffff25;
            border-radius: 12px;
            padding: 16px;
            margin-top: 12px;
        }

        #wallet .shopping-reward-name {
            font-size: 14px;
            font-weight: 700;
            color: #fff;
        }

        #wallet .shopping-info {
            font-size: 13px;
            line-height: 1.7;
            color: #d1d8e6;
            margin-top: 8px;
        }

        #wallet .shopping-amount {
            display: block;
            font-size: 27px;
            font-weight: 800;
            color: #a1f0cf;
            margin: 12px 0;
        }

        #wallet .shopping-status {
            display: inline-block;
            margin-top: 12px;
            font-size: 13px;
            font-weight: 700;
        }

        #wallet .shopping-status.enough {
            color: #99efb9;
        }

        #wallet .shopping-status.short {
            color: #ffb3c2;
        }

        #wallet .shopping-status.check {
            color: #ffdb91;
        }

        #wallet .shopping-notes {
            color: #c6ccda;
            font-size: 12px;
            line-height: 1.8;
            margin-top: 16px;
        }

        #wallet .shopping-source {
            display: inline-block;
            color: #9bdcff;
            font-size: 13px;
            text-decoration: underline;
            margin-top: 14px;
        }

        @media (max-width: 480px) {
            #wallet .shopping-breakdown {
                padding: 16px;
            }
        }
    `;

    document.head.appendChild(style);

    // =====================================
    // HELPER FUNCTIONS
    // =====================================

    function make(tag, className, text) {

        const element =
            document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;
    }

    function format(value) {

        return Number(value).toLocaleString(
            "en-ZA",
            {
                maximumFractionDigits: 2
            }
        );
    }

    function formatRand(value) {

        return Number(value).toLocaleString(
            "en-ZA",
            {
                style: "currency",
                currency: "ZAR"
            }
        );
    }

    // =====================================
    // DISPLAY SHOPPING REWARDS
    // =====================================

    function displayShoppingRewards() {

        // Remove any previous shopping breakdown
        document.getElementById(
            "shoppingBreakdown"
        )?.remove();

        const goal = goalSelect.value;

        if (
            goal !== "groceries" &&
            goal !== "shopping" &&
            goal !== "anything"
        ) {
            return;
        }

        const accounts =
            PerkPilotWallet.getAll();

        let results =
            PerkPilotShopping.evaluateWallet(accounts);

        // For groceries, prioritise grocery programmes.
        if (goal === "groceries") {

            results = results.filter(result =>
                result.type === "redeemable-points" ||
                result.type === "membership-discount"
            );
        }

        if (!results.length) {
            return;
        }

        const panel = make(
            "section",
            "shopping-breakdown"
        );

        panel.id = "shoppingBreakdown";

        panel.appendChild(
            make(
                "h3",
                "",
                "🛒 Your Grocery & Shopping Rewards"
            )
        );

        panel.appendChild(
            make(
                "p",
                "shopping-notes",
                "These results use balances entered by you and the programme rules stored in PerkPilot. They are not live account balances, confirmed offers or automatic redemptions."
            )
        );

        // Evaluate each supported account
        results.forEach(result => {

            const programme = make(
                "div",
                "shopping-programme"
            );

            programme.appendChild(
                make(
                    "h4",
                    "",
                    result.programme
                )
            );

            // ============================
            // CLICKS CLUBCARD
            // ============================

            if (
                result.type ===
                "cashback-conversion"
            ) {

                programme.appendChild(
                    make(
                        "p",
                        "shopping-info",
                        `Your entered points: ${format(result.enteredBalance)}`
                    )
                );

                const reward = make(
                    "div",
                    "shopping-reward"
                );

                reward.appendChild(
                    make(
                        "div",
                        "shopping-reward-name",
                        "💳 Estimated ClubCard Cashback Conversion"
                    )
                );

                reward.appendChild(
                    make(
                        "span",
                        "shopping-amount",
                        formatRand(
                            result.estimatedRandValue
                        )
                    )
                );

                reward.appendChild(
                    make(
                        "p",
                        "shopping-info",
                        "Estimated conversion value only. These points must undergo the provider's qualifying conversion process before cashback becomes available."
                    )
                );

                if (
                    result.meetsQualificationThreshold
                ) {

                    reward.appendChild(
                        make(
                            "span",
                            "shopping-status enough",
                            "✓ Entered balance meets the coded 50-point threshold"
                        )
                    );

                } else {

                    reward.appendChild(
                        make(
                            "span",
                            "shopping-status short",
                            `${format(result.pointsMissing)} more points needed to reach the coded threshold`
                        )
                    );
                }

                programme.appendChild(reward);
            }

            // ============================
            // PICK N PAY SMART SHOPPER
            // ============================

            if (
                result.type ===
                "redeemable-points"
            ) {

                const reward = make(
                    "div",
                    "shopping-reward"
                );

                reward.appendChild(
                    make(
                        "div",
                        "shopping-reward-name",
                        "🛒 Smart Shopper Rewards"
                    )
                );

                reward.appendChild(
                    make(
                        "span",
                        "shopping-amount",
                        `${format(result.enteredBalance)} points`
                    )
                );

                result.rewards.forEach(item => {

                    reward.appendChild(
                        make(
                            "p",
                            "shopping-info",
                            item.status
                        )
                    );
                });

                reward.appendChild(
                    make(
                        "span",
                        "shopping-status check",
                        "Check current redemption value with Pick n Pay"
                    )
                );

                programme.appendChild(reward);
            }

            // ============================
            // CHECKERS XTRA SAVINGS
            // ============================

            if (
                result.type ===
                "membership-discount"
            ) {

                const reward = make(
                    "div",
                    "shopping-reward"
                );

                reward.appendChild(
                    make(
                        "div",
                        "shopping-reward-name",
                        "🏷️ Checkers Xtra Savings"
                    )
                );

                reward.appendChild(
                    make(
                        "p",
                        "shopping-info",
                        "This is primarily a membership discount programme, not a traditional redeemable points wallet."
                    )
                );

                result.rewards.forEach(item => {

                    reward.appendChild(
                        make(
                            "p",
                            "shopping-info",
                            item.status
                        )
                    );
                });

                reward.appendChild(
                    make(
                        "span",
                        "shopping-status check",
                        "Check current member offers"
                    )
                );

                programme.appendChild(reward);
            }

            // ============================
            // IMPORTANT CONDITIONS
            // ============================

            if (
                Array.isArray(result.importantNotes)
            ) {

                programme.appendChild(
                    make(
                        "p",
                        "shopping-notes",
                        result.importantNotes.join(" • ")
                    )
                );
            }

            // ============================
            // PROVIDER SOURCE
            // ============================

            if (
                typeof result.source === "string" &&
                result.source.startsWith("https://")
            ) {

                const link = make(
                    "a",
                    "shopping-source",
                    "Check provider information ↗"
                );

                link.href = result.source;
                link.target = "_blank";
                link.rel = "noopener noreferrer";

                programme.appendChild(link);
            }

            panel.appendChild(programme);
        });

        suggestions.hidden = false;
        suggestions.appendChild(panel);
    }

    // Runs after the existing wallet
    // recommendation handler.

    goalForm.addEventListener(
        "submit",
        displayShoppingRewards
    );

})();
