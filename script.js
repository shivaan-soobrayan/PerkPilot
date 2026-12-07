
/* ==================================================
   REWARDZA
   Loyalty Recommendation & Comparison Engine
   Version 2.0
   ================================================== */

// Existing programme information.
// Verify benefits and URLs before commercial launch.

const programmes = [
    {
        name: "Ster-Kinekor SK Club",
        icon: "🎬",
        interests: ["movies"],
        priorities: [
            "discounts", "points",
            "freebies", "experiences"
        ],
        membership: "free",
        description:
            "A cinema loyalty programme for movie lovers.",
        benefits: [
            "Half-price Tuesday movie offers",
            "Earn points towards rewards",
            "Birthday and member benefits"
        ],
        note: "Terms and eligible screenings apply.",
        website:
            "https://www.sterkinekor.com/club-loyalty-sk-club"
    },

    {
        name: "Discovery Vitality",
        icon: "💜",
        interests: [
            "movies", "fitness",
            "travel", "groceries"
        ],
        priorities: [
            "discounts", "cashback",
            "experiences"
        ],
        membership: "paid",
        description:
            "Lifestyle rewards for eligible Vitality members.",
        benefits: [
            "Qualifying cinema ticket discounts",
            "Eligible gym and fitness benefits",
            "Selected travel and healthy food rewards"
        ],
        note:
            "Requires eligible Vitality membership. " +
            "Costs, activation and eligibility rules apply.",
        website:
            "https://www.discovery.co.za/vitality/rewards"
    },

    {
        name: "Starbucks Rewards",
        icon: "☕",
        interests: ["food"],
        priorities: ["points", "freebies"],
        membership: "free",
        description:
            "Earn Stars through qualifying Starbucks purchases.",
        benefits: [
            "Collect Stars on eligible purchases",
            "Redeem Stars for eligible rewards",
            "Additional benefits at qualifying levels"
        ],
        note:
            "App, payment and redemption rules apply.",
        website:
            "https://www.starbucks.co.za/rewards"
    },

    {
        name: "Spur Family Club",
        icon: "🍔",
        interests: ["food"],
        priorities: [
            "points", "cashback", "freebies"
        ],
        membership: "free",
        description:
            "Restaurant rewards for Spur customers and families.",
        benefits: [
            "Earn rewards on eligible dining",
            "Use accumulated rewards at Spur",
            "Selected family and birthday benefits"
        ],
        note:
            "Check qualifying purchases and reward terms.",
        website:
            "https://www.spursteakranches.com/za/faq/family-club"
    },

    {
        name: "Pick n Pay Smart Shopper",
        icon: "🛒",
        interests: ["groceries", "shopping"],
        priorities: [
            "points", "discounts", "cashback"
        ],
        membership: "free",
        description:
            "Everyday shopping rewards at Pick n Pay.",
        benefits: [
            "Earn Smart Shopper points",
            "Access qualifying member discounts",
            "Redeem eligible points on purchases"
        ],
        note:
            "Registration and programme conditions apply.",
        website:
            "https://www.pnp.co.za/"
    },

    {
        name: "Clicks ClubCard",
        icon: "💊",
        interests: ["shopping"],
        priorities: [
            "points", "cashback", "discounts"
        ],
        membership: "free",
        description:
            "Rewards on eligible health, beauty and retail shopping.",
        benefits: [
            "Earn ClubCard points",
            "Convert qualifying points to cashback",
            "Access selected member offers"
        ],
        note:
            "Minimum points and qualifying periods apply.",
        website:
            "https://clicks.co.za/clubcard"
    },

    {
        name: "Checkers Xtra Savings",
        icon: "🛍️",
        interests: ["groceries"],
        priorities: ["discounts"],
        membership: "free",
        description:
            "A programme focused on eligible shopping discounts.",
        benefits: [
            "Access Xtra Savings offers",
            "Save on selected products",
            "Use your card or linked digital account"
        ],
        note:
            "Offers and eligible products may change.",
        website:
            "https://www.checkers.co.za/registration"
    },

    {
        name: "SAA Voyager",
        icon: "✈️",
        interests: ["travel"],
        priorities: [
            "points", "experiences", "freebies"
        ],
        membership: "free",
        description:
            "A frequent flyer programme for qualifying travel.",
        benefits: [
            "Earn miles on eligible flights",
            "Redeem miles for qualifying rewards",
            "Access benefits based on membership tier"
        ],
        note:
            "Earning, tier and redemption conditions apply.",
        website:
            "https://voyager.flysaa.com/programme-overview"
    }
];


/* ==================================================
   02. DISPLAY LABELS
   ================================================== */

const interestLabels = {
    movies: "Movies",
    food: "Food & Dining",
    groceries: "Groceries",
    shopping: "Shopping",
    travel: "Travel",
    fitness: "Fitness"
};

const priorityLabels = {
    discounts: "Discounts",
    points: "Points",
    cashback: "Cashback",
    experiences: "Experiences",
    freebies: "Free rewards"
};


/* ==================================================
   03. SMART MATCHING ALGORITHM
   ================================================== */

function calculateMatch(programme, customer) {

    const matchingInterests =
        programme.interests.filter(
            interest => customer.interests.includes(interest)
        );

    // Exclude irrelevant programmes.

    if (!matchingInterests.length) {
        return null;
    }

    // Respect free membership preference.

    if (
        customer.membership === "free" &&
        programme.membership === "paid"
    ) {
        return null;
    }

    const priorityMatches =
        programme.priorities.includes(customer.priority);

    let score = matchingInterests.length * 10;

    // Reward priority match.

    if (priorityMatches) {
        score += 8;
    }

    // Free membership preference.

    if (programme.membership === "free") {
        score += 3;
    }

    // Additional consideration for low spending.

    if (
        customer.spending === "low" &&
        programme.membership === "free"
    ) {
        score += 3;
    }

    // High spending alone does not justify
    // recommending a paid membership.

    return {
        ...programme,
        score,
        matchingInterests,
        priorityMatches
    };
}


/* ==================================================
   04. GENERATE RECOMMENDATIONS
   ================================================== */

function getRecommendations(customer) {

    return programmes

        .map(programme =>
            calculateMatch(programme, customer)
        )

        .filter(Boolean)

        .sort((a, b) =>
            b.score - a.score ||
            a.name.localeCompare(b.name)
        );
}


/* ==================================================
   05. SAFE HTML ELEMENT CREATION
   ================================================== */

function rewardElement(tag, text, className) {

    const element = document.createElement(tag);

    if (text !== undefined) {
        element.textContent = text;
    }

    if (className) {
        element.className = className;
    }

    return element;
}


/* ==================================================
   06. PROGRAMME MEMBERSHIP LABEL
   ================================================== */

function membershipLabel(programme) {

    return programme.membership === "free"

        ? "Free loyalty membership"

        : "Paid or eligible membership required";
}


/* ==================================================
   07. OFFICIAL PROGRAMME LINK
   ================================================== */

function officialLink(programme) {

    const link = rewardElement(
        "a",
        "View Official Programme →"
    );

    link.href = programme.website;

    link.target = "_blank";

    link.rel = "noopener noreferrer";

    return link;
}


/* ==================================================
   08. PROGRAMME BENEFITS
   ================================================== */

function benefitList(programme) {

    const list = rewardElement("ul");

    programme.benefits.forEach(benefit => {

        list.append(
            rewardElement("li", benefit)
        );

    });

    return list;
}


/* ==================================================
   09. SIDE-BY-SIDE COMPARISON ENGINE
   ================================================== */

function renderComparison(matches, container) {

    container.replaceChildren();

    container.hidden = matches.length < 2;

    if (container.hidden) {
        return;
    }

    container.append(
        rewardElement(
            "h3",
            "Compare your selected programmes"
        )
    );

    // Responsive scrollable comparison container.

    const scroll = rewardElement("div");

    scroll.style.overflowX = "auto";

    scroll.tabIndex = 0;

    scroll.setAttribute("role", "region");

    scroll.setAttribute(
        "aria-label",
        "Scrollable programme comparison"
    );

    // Create comparison table.

    const table = rewardElement("table");

    Object.assign(table.style, {

        width: "100%",

        minWidth: "540px",

        borderCollapse: "collapse",

        marginTop: "12px",

        textAlign: "left"

    });

    // Comparison table headings.

    const head = table.createTHead().insertRow();

    const label = rewardElement("th", "Feature");

    label.scope = "col";

    head.append(label);

    matches.forEach(programme => {

        const th = rewardElement(

            "th",

            programme.icon + " " + programme.name

        );

        th.scope = "col";

        head.append(th);

    });

    // Comparison table content.

    const body = table.createTBody();

    const fields = [

        [
            "Membership",
            membershipLabel
        ],

        [
            "Categories",

            programme => programme.interests

                .map(interest =>
                    interestLabels[interest] || interest
                )

                .join(", ")
        ],

        [
            "Reward types",

            programme => programme.priorities

                .map(priority =>
                    priorityLabels[priority] || priority
                )

                .join(", ")
        ],

        [
            "Benefits to verify",
            benefitList
        ],

        [
            "Conditions",
            programme => programme.note
        ],

        [
            "Provider website",
            officialLink
        ]

    ];

    // Generate comparison rows.

    fields.forEach(([name, value]) => {

        const row = body.insertRow();

        const th = rewardElement("th", name);

        th.scope = "row";

        row.append(th);

        matches.forEach(programme => {

            const cell = row.insertCell();

            const content = value(programme);

            if (typeof content === "string") {

                cell.textContent = content;

            } else {

                cell.append(content);

            }

        });

    });

    // Style comparison table cells.

    table.querySelectorAll("th, td")
        .forEach(cell => {

            Object.assign(cell.style, {

                padding: "12px",

                border: "1px solid var(--border)",

                verticalAlign: "top"

            });

        });

    table.querySelectorAll("ul")
        .forEach(list => {

            list.style.paddingLeft = "18px";

        });

    table.querySelectorAll("a")
        .forEach(link => {

            link.style.textDecoration = "underline";

        });

    scroll.append(table);

    container.append(

        scroll,

        rewardElement(

            "p",

            "Check current costs, eligibility and benefits " +
            "with each provider before joining."

        )

    );
}


/* ==================================================
   10. DISPLAY RECOMMENDATIONS
   ================================================== */

function displayRecommendations(matches) {

    const results =
        document.getElementById("results");

    const list =
        document.getElementById("recommendationList");

    if (!results || !list) {
        return;
    }

    // Remove previous results.

    list.replaceChildren();

    document.getElementById(
        "rewardzaComparisonControls"
    )?.remove();

    document.getElementById(
        "rewardzaComparison"
    )?.remove();

    results.hidden = false;

    // Handle no matching programmes.

    if (!matches.length) {

        list.append(

            rewardElement(

                "p",

                "No suitable programmes were found. " +
                "Try more interests or a different " +
                "membership preference."

            )

        );

    } else {

        /* ==========================================
           COMPARISON CONTROLS
           ========================================== */

        const controls = rewardElement("div");

        controls.id =
            "rewardzaComparisonControls";

        controls.style.marginBottom = "20px";

        const status = rewardElement(

            "p",

            "Select up to 3 programmes to compare."

        );

        status.setAttribute("role", "status");

        const note = rewardElement(

            "p",

            "Matches are based on your preferences, " +
            "not guaranteed savings. Programme information " +
            "has not been independently verified."

        );

        note.style.color = "var(--muted)";

        const clear = rewardElement(

            "button",

            "Clear comparison",

            "secondary-button"

        );

        clear.type = "button";

        clear.disabled = true;

        clear.style.marginTop = "10px";

        controls.append(status, note, clear);


        /* ==========================================
           COMPARISON PANEL
           ========================================== */

        const comparison = rewardElement(

            "div",

            undefined,

            "advisor-card"

        );

        comparison.id = "rewardzaComparison";

        comparison.hidden = true;

        comparison.style.maxWidth = "none";

        comparison.style.marginBottom = "24px";

        list.before(controls, comparison);


        /* ==========================================
           SELECTED PROGRAMMES
           ========================================== */

        const selected = new Set();

        const checkboxes = [];


        /* ==========================================
           UPDATE COMPARISON
           ========================================== */

        function refreshComparison() {

            checkboxes.forEach(
                ({ input, programme }) => {

                    input.checked =
                        selected.has(programme.name);

                    input.disabled =
                        selected.size >= 3 &&
                        !input.checked;

                }
            );

            clear.disabled = selected.size === 0;

            status.textContent =

                `${selected.size}/3 selected. ` +

                (
                    selected.size < 2

                        ? "Select at least 2 to compare."

                        : "Comparison is shown below."
                );

            renderComparison(

                matches.filter(programme =>

                    selected.has(programme.name)

                ),

                comparison

            );

        }


        /* ==========================================
           CLEAR COMPARISON
           ========================================== */

        clear.addEventListener("click", () => {

            selected.clear();

            refreshComparison();

        });


        /* ==========================================
           GENERATE RECOMMENDATION CARDS
           ========================================== */

        matches.forEach(programme => {

            const card = rewardElement(

                "article",

                undefined,

                "recommendation-card"

            );


            // Recommendation badge.

            const badge = rewardElement(

                "span",

                programme.score === matches[0].score

                    ? "★ TOP MATCH"

                    : "✓ SUITABLE MATCH",

                "match-badge"

            );


            // Programme name.

            const heading = rewardElement(

                "h3",

                programme.icon + " " + programme.name

            );


            // Match explanation.

            const reason = rewardElement(

                "p",

                "Why this matches: " +

                programme.matchingInterests

                    .map(interest =>

                        interestLabels[interest] || interest

                    )

                    .join(", ") +

                (

                    programme.priorityMatches

                        ? ". Supports your preferred reward type."

                        : "."

                )

            );


            /* ======================================
               COMPARE PROGRAMME CHECKBOX
               ====================================== */

            const checkbox = rewardElement("input");

            checkbox.type = "checkbox";

            checkbox.setAttribute(

                "aria-label",

                "Compare " + programme.name

            );

            const choice = rewardElement(

                "label",

                undefined,

                "interest-option"

            );

            choice.append(

                checkbox,

                rewardElement(

                    "span",

                    "Compare this programme"

                )

            );


            // Handle comparison selection.

            checkbox.addEventListener("change", () => {

                if (
                    checkbox.checked &&
                    selected.size < 3
                ) {

                    selected.add(programme.name);

                } else {

                    selected.delete(programme.name);

                }

                refreshComparison();

            });

            checkboxes.push({

                input: checkbox,

                programme

            });


            /* ======================================
               BUILD FINAL CARD
               ====================================== */

            card.append(

                badge,

                heading,

                rewardElement(
                    "p",
                    programme.description
                ),

                rewardElement(
                    "p",
                    membershipLabel(programme)
                ),

                reason,

                benefitList(programme),

                rewardElement(
                    "p",
                    programme.note
                ),

                choice,

                officialLink(programme)

            );

            list.append(card);

        });

        refreshComparison();

    }


    /* ==============================================
       SCROLL TO RECOMMENDATIONS
       ============================================== */

    const reduceMotion = window.matchMedia(

        "(prefers-reduced-motion: reduce)"

    ).matches;

    results.scrollIntoView({

        behavior: reduceMotion ? "auto" : "smooth",

        block: "start"

    });
}


/* ==================================================
   11. CUSTOMER QUESTIONNAIRE
   ================================================== */

const loyaltyForm =
    document.getElementById("loyaltyForm");

if (loyaltyForm) {

    loyaltyForm.addEventListener("submit", event => {

        event.preventDefault();


        /* ==========================================
           COLLECT SELECTED INTERESTS
           ========================================== */

        const interests = Array.from(

            loyaltyForm.querySelectorAll(

                'input[name="interests"]:checked'

            ),

            input => input.value

        );


        /* ==========================================
           COLLECT CUSTOMER PREFERENCES
           ========================================== */

        const spending =

            document.getElementById("spending").value;

        const priority =

            document.getElementById("priority").value;

        const membership =

            document.getElementById("membership").value;


        /* ==========================================
           FORM VALIDATION
           ========================================== */

        if (!interests.length) {

            alert(

                "Please select at least one interest."

            );

            return;

        }

        if (!spending || !priority || !membership) {

            alert(

                "Please complete all the questions."

            );

            return;

        }


        /* ==========================================
           CUSTOMER PROFILE
           ========================================== */

        const customer = {

            interests,

            spending,

            priority,

            membership

        };


        /* ==========================================
           GENERATE AND DISPLAY MATCHES
           ========================================== */

        const matches =
            getRecommendations(customer);

        displayRecommendations(matches);

    });

}


/* ==================================================
   END OF REWARDZA RECOMMENDATION ENGINE
   ================================================== */
