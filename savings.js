
/* ==================================================
   REWARDZA
   Smart Savings Estimator
   Version 1.0
   ================================================== */

document.addEventListener("DOMContentLoaded", () => {

    "use strict";


    /* ==================================================
       01. FIND INSERTION POINT
       ================================================== */

    const anchor =
        document.getElementById("retailerLookup") ||
        document.getElementById("directory") ||
        document.getElementById("programmes");

    if (!anchor || document.getElementById("savingsEstimator")) {
        return;
    }


    /* ==================================================
       02. SAFE ELEMENT GENERATOR
       ================================================== */

    function create(tag, className, text) {

        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;

    }


    /* ==================================================
       03. SOUTH AFRICAN CURRENCY FORMAT
       ================================================== */

    function formatMoney(amount) {

        return new Intl.NumberFormat("en-ZA", {

            style: "currency",

            currency: "ZAR",

            minimumFractionDigits: 2,

            maximumFractionDigits: 2

        }).format(amount);

    }


    /* ==================================================
       04. CREATE SAVINGS SECTION
       ================================================== */

    const section = create(
        "section",
        "advisor-section reward-directory"
    );

    section.id = "savingsEstimator";

    const container = create("div", "container");

    const heading = create("div", "section-heading");

    heading.append(

        create(
            "span",
            "section-label",
            "REWARDZA SMART SAVINGS"
        ),

        create(
            "h2",
            "",
            "How Much Could You Save?"
        ),

        create(
            "p",
            "",
            "Estimate your potential loyalty rewards, " +
            "compare membership costs and discover " +
            "whether a programme could be worth joining."
        )

    );

    container.appendChild(heading);


    /* ==================================================
       05. CREATE CALCULATOR PANEL
       ================================================== */

    const panel = create(
        "div",
        "advisor-card directory-filter-panel"
    );

    const form = create("form");

    form.id = "savingsForm";

    const introduction = create(

        "p",

        "field-description",

        "Adjust the example values below using your own " +
        "spending and reward assumptions. These are not " +
        "actual programme rates."

    );

    form.appendChild(introduction);


    /* ==================================================
       06. NUMBER INPUT GENERATOR
       ================================================== */

    function createField(
        id,
        title,
        value,
        min,
        max,
        step,
        description
    ) {

        const group = create("div", "form-group");

        const label = create("label", "", title);

        label.htmlFor = id;

        const input = create(
            "input",
            "directory-search"
        );

        input.id = id;

        input.type = "number";

        input.min = String(min);

        input.max = String(max);

        input.step = String(step);

        input.defaultValue = String(value);

        input.required = true;

        input.inputMode = "decimal";

        const help = create(
            "p",
            "field-description",
            description
        );

        help.id = id + "Help";

        help.style.marginTop = "8px";

        input.setAttribute(
            "aria-describedby",
            help.id
        );

        group.append(
            label,
            input,
            help
        );

        return {
            group,
            input
        };

    }


    /* ==================================================
       07. MONTHLY SPENDING
       ================================================== */

    const spending = createField(

        "savingsSpending",

        "Monthly spending (R)",

        3500,

        0,

        10000000,

        0.01,

        "How much do you normally spend each month?"

    );


    /* ==================================================
       08. ELIGIBLE SPENDING
       ================================================== */

    const eligible = createField(

        "savingsEligible",

        "Eligible spending (%)",

        100,

        0,

        100,

        0.01,

        "What percentage of your spending qualifies for rewards?"

    );


    /* ==================================================
       09. ESTIMATED REWARD RATE
       ================================================== */

    const rewardRate = createField(

        "savingsRate",

        "Estimated reward rate (%)",

        5,

        0,

        100,

        0.01,

        "Enter a hypothetical or provider-confirmed reward rate."

    );


    /* ==================================================
       10. MEMBERSHIP FEE
       ================================================== */

    const membershipFee = createField(

        "savingsFee",

        "Monthly membership fee (R)",

        0,

        0,

        1000000,

        0.01,

        "Enter zero if the programme has no membership fee."

    );


    /* ==================================================
       11. MONTHLY REWARD LIMIT
       ================================================== */

    const rewardLimit = createField(

        "savingsLimit",

        "Monthly reward limit (R)",

        0,

        0,

        10000000,

        0.01,

        "Enter the monthly reward cap, or zero if you want to model no cap."

    );


    /* ==================================================
       12. ADD FIELDS TO FORM
       ================================================== */

    const fields = [

        spending,

        eligible,

        rewardRate,

        membershipFee,

        rewardLimit

    ];

    fields.forEach(field => {

        form.appendChild(field.group);

    });


    /* ==================================================
       13. CALCULATOR ACTIONS
       ================================================== */

    const actions = create(
        "div",
        "directory-filter-actions"
    );

    const calculateButton = create(

        "button",

        "primary-button",

        "💰 Calculate My Savings"

    );

    calculateButton.type = "submit";

    const resetButton = create(

        "button",

        "secondary-button",

        "Reset Calculator"

    );

    resetButton.type = "reset";

    actions.append(
        calculateButton,
        resetButton
    );

    form.appendChild(actions);

    panel.appendChild(form);

    container.appendChild(panel);


    /* ==================================================
       14. RESULTS SECTION
       ================================================== */

    const resultsHeading = create(

        "div",

        "section-heading"

    );

    resultsHeading.style.marginTop = "40px";

    resultsHeading.append(

        create(
            "h2",
            "",
            "Your Estimated Savings"
        ),

        create(
            "p",
            "",
            "Based on your spending and reward assumptions."
        )

    );

    container.appendChild(resultsHeading);

    const results = create(

        "div",

        "recommendation-grid"

    );

    results.id = "savingsResults";

    results.setAttribute("aria-live", "polite");

    container.appendChild(results);


    /* ==================================================
       15. FINANCIAL INSIGHT PANEL
       ================================================== */

    const insight = create(

        "div",

        "advisor-card directory-filter-panel"

    );

    insight.id = "savingsInsight";

    insight.style.marginTop = "25px";

    insight.setAttribute("role", "status");

    container.appendChild(insight);


    /* ==================================================
       16. ANNUAL PROJECTION
       ================================================== */

    const projection = create(

        "div",

        "advisor-card directory-filter-panel"

    );

    projection.style.marginTop = "25px";

    container.appendChild(projection);


    /* ==================================================
       17. DISCLAIMER
       ================================================== */

    const disclaimer = create(

        "p",

        "directory-disclaimer",

        "These calculations are hypothetical estimates, " +

        "not guaranteed savings or verified programme offers. " +

        "Actual rewards may depend on spending restrictions, " +

        "membership status, expiry dates, reward limits, " +

        "redemption rules and changing provider terms. " +

        "Annual estimates assume the same spending and " +

        "reward conditions for twelve months. " +

        "Non-cash rewards are included only at the " +

        "estimated monetary value you enter."

    );

    container.appendChild(disclaimer);

    section.appendChild(container);

    anchor.after(section);


    /* ==================================================
       18. ADD NAVIGATION LINK
       ================================================== */

    const navigation =
        document.querySelector(".nav-links");

    if (

        navigation &&

        !navigation.querySelector(
            'a[href="#savingsEstimator"]'
        )

    ) {

        const link = create(

            "a",

            "",

            "Savings"

        );

        link.href = "#savingsEstimator";

        const retailerLink =
            navigation.querySelector(
                'a[href="#retailerLookup"]'
            );

        if (retailerLink) {

            retailerLink.after(link);

        } else {

            navigation.appendChild(link);

        }

    }


    /* ==================================================
       19. CALCULATION ENGINE
       ================================================== */

    function calculateSavings() {

        const monthlySpending =
            spending.input.valueAsNumber;

        const eligiblePercentage =
            eligible.input.valueAsNumber;

        const rate =
            rewardRate.input.valueAsNumber;

        const fee =
            membershipFee.input.valueAsNumber;

        const limit =
            rewardLimit.input.valueAsNumber;


        /* ELIGIBLE SPENDING */

        const eligibleSpending =

            monthlySpending *

            (eligiblePercentage / 100);


        /* CALCULATE GROSS REWARDS */

        const uncappedRewards =

            eligibleSpending *

            (rate / 100);


        /* APPLY MONTHLY REWARD CAP */

        const grossMonthly = limit > 0

            ? Math.min(uncappedRewards, limit)

            : uncappedRewards;


        /* DEDUCT MEMBERSHIP COST */

        const netMonthly =

            grossMonthly - fee;


        /* ANNUAL ESTIMATES */

        const grossAnnual =

            grossMonthly * 12;

        const annualFees =

            fee * 12;

        const netAnnual =

            netMonthly * 12;


        /* BREAK-EVEN SPENDING */

        const effectiveRate =

            (eligiblePercentage / 100) *

            (rate / 100);

        let breakEven = null;

        if (fee === 0) {

            breakEven = 0;

        } else if (

            effectiveRate > 0 &&

            (limit === 0 || limit >= fee)

        ) {

            breakEven = fee / effectiveRate;

        }


        /* NET RETURN PERCENTAGE */

        const netReturn = monthlySpending > 0

            ? (netMonthly / monthlySpending) * 100

            : null;


        return {

            monthlySpending,

            eligibleSpending,

            eligiblePercentage,

            rate,

            fee,

            limit,

            uncappedRewards,

            grossMonthly,

            netMonthly,

            grossAnnual,

            annualFees,

            netAnnual,

            breakEven,

            netReturn

        };

    }


    /* ==================================================
       20. CREATE RESULT CARD
       ================================================== */

    function resultCard(
        icon,
        title,
        amount,
        description,
        useNetColour = false
    ) {

        const card = create(

            "article",

            "recommendation-card"

        );

        const image = create(

            "div",

            "category-icon",

            icon

        );

        image.style.marginBottom = "0";

        const heading = create(

            "h3",

            "",

            title

        );

        const value = create(

            "h2",

            "",

            formatMoney(amount)

        );

        value.style.fontSize = "clamp(1.7rem, 4vw, 2.2rem)";

        value.style.color = useNetColour

            ? amount > 0

                ? "var(--success)"

                : amount < 0

                    ? "var(--danger)"

                    : "var(--text)"

            : "var(--purple-soft)";

        const detail = create(

            "p",

            "",

            description

        );

        card.append(

            image,

            heading,

            value,

            detail

        );

        return card;

    }


    /* ==================================================
       21. DISPLAY FINANCIAL INSIGHTS
       ================================================== */

    function renderInsight(data) {

        insight.replaceChildren();

        let title;

        let message;

        let colour;


        /* POSITIVE NET SAVINGS */

        if (data.netMonthly > 0.005) {

            title = "Potential Positive Value";

            colour = "var(--success)";

            message =

                `Under your assumptions, rewards exceed ` +

                `membership costs by ` +

                `${formatMoney(data.netMonthly)} per month. ` +

                `Check actual programme requirements before joining.`;

        }


        /* NEGATIVE NET SAVINGS */

        else if (data.netMonthly < -0.005) {

            title = "Membership Costs Exceed Rewards";

            colour = "var(--danger)";

            message =

                `Your estimated membership costs exceed ` +

                `rewards by ` +

                `${formatMoney(Math.abs(data.netMonthly))} ` +

                `per month. Consider a lower-cost programme ` +

                `or assess whether additional benefits justify the fee.`;

        }


        /* BREAK-EVEN RESULT */

        else {

            title = "Approximately Break-Even";

            colour = "var(--warning)";

            message =

                "Your estimated rewards approximately " +

                "equal your membership costs. Other " +

                "programme benefits may affect its value.";

        }

        const heading = create("h3", "", title);

        heading.style.color = colour;

        heading.style.marginBottom = "12px";

        insight.append(

            heading,

            create("p", "", message)

        );


        /* BREAK-EVEN INFORMATION */

        let breakEvenText;

        if (data.fee === 0) {

            breakEvenText =

                "Break-even: No membership fee to recover.";

        } else if (data.breakEven === null) {

            breakEvenText =

                "Break-even is not achievable under " +

                "your current reward rate, eligible " +

                "spending percentage or reward cap.";

        } else {

            breakEvenText =

                `Estimated break-even spending: ` +

                `${formatMoney(data.breakEven)} per month.`;

        }

        const breakEven = create(

            "p",

            "directory-note",

            breakEvenText

        );

        breakEven.style.marginTop = "15px";

        insight.appendChild(breakEven);


        /* RETURN ON SPENDING */

        const returnText = data.netReturn === null

            ? "Net return is undefined when spending is zero."

            : `Estimated net return on spending: ` +

              `${data.netReturn.toFixed(2)}%.`;

        const returnRate = create(

            "p",

            "",

            returnText

        );

        returnRate.style.marginTop = "12px";

        insight.appendChild(returnRate);


        /* REWARD CAP NOTICE */

        if (

            data.limit > 0 &&

            data.uncappedRewards > data.limit

        ) {

            const capNotice = create(

                "p",

                "directory-note",

                `Your monthly reward cap of ` +

                `${formatMoney(data.limit)} has been applied.`

            );

            capNotice.style.marginTop = "12px";

            insight.appendChild(capNotice);

        }

    }


    /* ==================================================
       22. ANNUAL PROJECTION TABLE
       ================================================== */

    function renderProjection(data) {

        projection.replaceChildren();

        const title = create(

            "h3",

            "",

            "12-Month Savings Projection"

        );

        title.style.marginBottom = "20px";

        projection.appendChild(title);

        const wrapper = create("div");

        wrapper.style.overflowX = "auto";

        const table = create("table");

        Object.assign(table.style, {

            width: "100%",

            minWidth: "460px",

            borderCollapse: "collapse",

            fontSize: "0.9rem"

        });

        const thead = create("thead");

        const header = create("tr");

        [

            "Period",

            "Gross Rewards",

            "Membership Fees",

            "Net Savings"

        ].forEach(text => {

            const cell = create("th", "", text);

            cell.scope = "col";

            Object.assign(cell.style, {

                padding: "12px",

                textAlign: "left",

                background: "var(--surface-light)",

                borderBottom: "1px solid var(--border)"

            });

            header.appendChild(cell);

        });

        thead.appendChild(header);

        table.appendChild(thead);

        const tbody = create("tbody");

        [1, 3, 6, 9, 12].forEach(months => {

            const row = create("tr");

            const net = data.netMonthly * months;

            const values = [

                `${months} month${months === 1 ? "" : "s"}`,

                formatMoney(data.grossMonthly * months),

                formatMoney(data.fee * months),

                formatMoney(net)

            ];

            values.forEach((value, index) => {

                const cell = create("td", "", value);

                Object.assign(cell.style, {

                    padding: "12px",

                    borderBottom: "1px solid var(--border)",

                    whiteSpace: "nowrap"

                });

                if (index === 3) {

                    cell.style.fontWeight = "700";

                    cell.style.color = net > 0

                        ? "var(--success)"

                        : net < 0

                            ? "var(--danger)"

                            : "var(--text)";

                }

                row.appendChild(cell);

            });

            tbody.appendChild(row);

        });

        table.appendChild(tbody);

        wrapper.appendChild(table);

        projection.appendChild(wrapper);

    }


    /* ==================================================
       23. MAIN RESULTS RENDERER
       ================================================== */

    function renderSavings() {

        const valid = fields.every(field =>

            field.input.validity.valid &&

            Number.isFinite(field.input.valueAsNumber)

        );

        if (!valid) {

            results.replaceChildren();

            projection.replaceChildren();

            insight.replaceChildren(

                create(

                    "p",

                    "",

                    "Please enter valid, non-negative " +

                    "values within the permitted ranges."

                )

            );

            return;

        }

        const data = calculateSavings();

        results.replaceChildren();


        /* MONTHLY GROSS REWARDS */

        results.appendChild(

            resultCard(

                "🎁",

                "Monthly Gross Rewards",

                data.grossMonthly,

                "Estimated rewards before membership fees."

            )

        );


        /* MONTHLY NET SAVINGS */

        results.appendChild(

            resultCard(

                "💰",

                "Monthly Net Savings",

                data.netMonthly,

                "Estimated rewards after monthly membership fees.",

                true

            )

        );


        /* ANNUAL NET SAVINGS */

        results.appendChild(

            resultCard(

                "📈",

                "Annual Net Savings",

                data.netAnnual,

                "Projected net value over twelve months.",

                true

            )

        );


        /* ELIGIBLE MONTHLY SPENDING */

        results.appendChild(

            resultCard(

                "🛒",

                "Eligible Spending",

                data.eligibleSpending,

                "Monthly spending assumed to qualify for rewards."

            )

        );


        /* ANNUAL GROSS REWARDS */

        results.appendChild(

            resultCard(

                "⭐",

                "Annual Gross Rewards",

                data.grossAnnual,

                "Projected annual rewards before fees."

            )

        );


        /* ANNUAL MEMBERSHIP COST */

        results.appendChild(

            resultCard(

                "💳",

                "Annual Membership Cost",

                data.annualFees,

                "Total estimated membership fees over twelve months."

            )

        );


        /* UPDATE ADDITIONAL INSIGHTS */

        renderInsight(data);

        renderProjection(data);

    }


    /* ==================================================
       24. FORM SUBMISSION
       ================================================== */

    form.addEventListener("submit", event => {

        event.preventDefault();

        renderSavings();

    });


    /* ==================================================
       25. LIVE CALCULATIONS
       ================================================== */

    fields.forEach(field => {

        field.input.addEventListener(

            "input",

            renderSavings

        );

    });


    /* ==================================================
       26. RESET CALCULATOR
       ================================================== */

    form.addEventListener("reset", () => {

        // Wait until the browser restores default values.

        requestAnimationFrame(renderSavings);

    });


    /* ==================================================
       27. INITIAL CALCULATION
       ================================================== */

    renderSavings();

});


/* ==================================================
   END OF REWARDZA SAVINGS ESTIMATOR
   ================================================== */
