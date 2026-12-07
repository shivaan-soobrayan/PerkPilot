
/* ==================================================
   REWARDZA
   Retailer Rewards Lookup
   Version 1.0
   ================================================== */

document.addEventListener("DOMContentLoaded", () => {

    "use strict";

    const catalogue =
        typeof programmes !== "undefined" &&
        Array.isArray(programmes)
            ? programmes
            : [];

    const anchor =
        document.getElementById("directory") ||
        document.getElementById("programmes");

    if (!anchor || document.getElementById("retailerLookup")) {
        return;
    }


    /* ==================================================
       01. RETAILER REFERENCE DATA

       Direct programme associations from our catalogue.
       Partner benefits must be verified before adding.
       ================================================== */

    const retailers = [

        {
            name: "Pick n Pay",
            icon: "🛒",
            category: "Groceries",
            aliases: [
                "pnp",
                "pick and pay",
                "picknpay",
                "smart shopper"
            ],
            programmes: [
                "Pick n Pay Smart Shopper"
            ]
        },

        {
            name: "Checkers",
            icon: "🛍️",
            category: "Groceries",
            aliases: [
                "xtra savings",
                "checkers hyper"
            ],
            programmes: [
                "Checkers Xtra Savings"
            ]
        },

        {
            name: "Clicks",
            icon: "💊",
            category: "Health & Beauty",
            aliases: [
                "clubcard",
                "club card",
                "pharmacy"
            ],
            programmes: [
                "Clicks ClubCard"
            ]
        },

        {
            name: "Spur",
            icon: "🍔",
            category: "Food & Dining",
            aliases: [
                "spur steak ranches",
                "family club"
            ],
            programmes: [
                "Spur Family Club"
            ]
        },

        {
            name: "Starbucks",
            icon: "☕",
            category: "Food & Beverages",
            aliases: [
                "coffee",
                "stars"
            ],
            programmes: [
                "Starbucks Rewards"
            ]
        },

        {
            name: "Ster-Kinekor",
            icon: "🎬",
            category: "Entertainment",
            aliases: [
                "ster kinekor",
                "sterkinekor",
                "sk",
                "sk club",
                "cinema",
                "movies"
            ],
            programmes: [
                "Ster-Kinekor SK Club"
            ]
        },

        {
            name: "South African Airways",
            icon: "✈️",
            category: "Travel",
            aliases: [
                "saa",
                "voyager",
                "flights",
                "airline"
            ],
            programmes: [
                "SAA Voyager"
            ]
        }

    ];


    /* ==================================================
       02. SAFE ELEMENT CREATION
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
       03. NORMALISE SEARCH TERMS
       ================================================== */

    function normalize(value) {

        return String(value)
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");

    }


    /* ==================================================
       04. CREATE RETAILER LOOKUP SECTION
       ================================================== */

    const section = create(
        "section",
        "advisor-section retailer-section"
    );

    section.id = "retailerLookup";

    const container = create("div", "container");

    const heading = create(
        "div",
        "section-heading"
    );

    heading.append(

        create(
            "span",
            "section-label",
            "REWARDZA RETAILER LOOKUP"
        ),

        create(
            "h2",
            "",
            "Where Are You Shopping?"
        ),

        create(
            "p",
            "",
            "Search for your favourite retailer, " +
            "restaurant, cinema or airline and discover " +
            "associated loyalty programmes."
        )

    );

    container.appendChild(heading);


    /* ==================================================
       05. SEARCH PANEL
       ================================================== */

    const searchPanel = create(
        "div",
        "advisor-card directory-filter-panel"
    );

    const searchGroup = create(
        "div",
        "form-group"
    );

    const label = create(
        "label",
        "",
        "Search for a retailer"
    );

    label.htmlFor = "retailerSearch";

    const search = create(
        "input",
        "directory-search"
    );

    search.id = "retailerSearch";

    search.type = "search";

    search.placeholder =
        "e.g. Checkers, Clicks, Spur, Pick n Pay...";

    search.autocomplete = "off";

    search.maxLength = 100;

    searchGroup.append(
        label,
        search
    );

    searchPanel.appendChild(searchGroup);


    /* ==================================================
       06. QUICK RETAILER SELECTION
       ================================================== */

    const quickHeading = create(
        "p",
        "field-description",
        "Quick searches"
    );

    const quickSearch = create(
        "div",
        "directory-tags"
    );

    quickSearch.style.marginBottom = "20px";

    retailers.forEach(retailer => {

        const button = create(
            "button",
            "secondary-button",
            `${retailer.icon} ${retailer.name}`
        );

        button.type = "button";

        Object.assign(button.style, {

            padding: "8px 13px",

            minHeight: "36px",

            fontSize: "0.82rem"

        });

        button.addEventListener("click", () => {

            search.value = retailer.name;

            renderResults();

        });

        quickSearch.appendChild(button);

    });

    searchPanel.append(
        quickHeading,
        quickSearch
    );


    /* ==================================================
       07. SEARCH STATUS AND RESET
       ================================================== */

    const actions = create(
        "div",
        "directory-filter-actions"
    );

    const status = create(
        "p",
        "directory-result-count"
    );

    status.setAttribute("role", "status");

    const resetButton = create(
        "button",
        "secondary-button",
        "Clear search"
    );

    resetButton.type = "button";

    resetButton.addEventListener("click", () => {

        search.value = "";

        renderResults();

        search.focus();

    });

    actions.append(
        status,
        resetButton
    );

    searchPanel.appendChild(actions);

    container.appendChild(searchPanel);


    /* ==================================================
       08. RESULTS CONTAINER
       ================================================== */

    const results = create(
        "div",
        "recommendation-grid directory-results"
    );

    results.id = "retailerResults";

    container.appendChild(results);


    /* ==================================================
       09. DISCLAIMER
       ================================================== */

    const disclaimer = create(

        "p",

        "directory-disclaimer",

        "Retailer associations are based on our reference " +
        "catalogue and have not been live-verified. " +
        "RewardZA does not guarantee that rewards can be " +
        "earned or redeemed at a particular branch. " +
        "Always check current provider terms."

    );

    container.appendChild(disclaimer);

    section.appendChild(container);

    anchor.after(section);


    /* ==================================================
       10. ADD NAVIGATION LINK
       ================================================== */

    const navigation =
        document.querySelector(".nav-links");

    if (
        navigation &&
        !navigation.querySelector(
            'a[href="#retailerLookup"]'
        )
    ) {

        const link = create(
            "a",
            "",
            "Retailers"
        );

        link.href = "#retailerLookup";

        const directoryLink =
            navigation.querySelector(
                'a[href="#directory"]'
            );

        if (directoryLink) {

            directoryLink.after(link);

        } else {

            navigation.appendChild(link);

        }

    }


    /* ==================================================
       11. FIND MATCHING RETAILERS
       ================================================== */

    function findRetailers(query) {

        const term = normalize(query);

        if (!term) {

            return [...retailers];

        }

        return retailers.filter(retailer => {

            const searchable = [

                retailer.name,

                retailer.category,

                ...retailer.aliases,

                ...retailer.programmes

            ];

            return searchable.some(value =>

                normalize(value).includes(term)

            );

        });

    }


    /* ==================================================
       12. FIND ASSOCIATED PROGRAMMES
       ================================================== */

    function getProgrammes(retailer) {

        return catalogue.filter(programme =>

            retailer.programmes.some(name =>

                normalize(name) ===
                normalize(programme.name)

            )

        );

    }


    /* ==================================================
       13. CHECK USER WALLET
       ================================================== */

    function walletContains(programme) {

        try {

            if (typeof PerkPilotWallet === "undefined") {
                return false;
            }

            const accounts = PerkPilotWallet.getAll();

            if (!Array.isArray(accounts)) {
                return false;
            }

            return accounts.some(account =>

                normalize(account.programme || "") ===

                normalize(programme.name)

            );

        } catch {

            return false;

        }

    }


    /* ==================================================
       14. ASK REWARDZA ABOUT A RETAILER
       ================================================== */

    function askAI(retailer) {

        const toggle =
            document.getElementById("chatbotToggle");

        const panel =
            document.getElementById("chatbotWindow");

        const input =
            document.getElementById("chatbotInput");

        if (!toggle || !panel || !input) {

            alert("Ask RewardZA is currently unavailable.");

            return;

        }

        if (input.disabled) {

            alert(
                "The AI assistant is processing another request."
            );

            return;

        }

        if (panel.hidden) {

            toggle.click();

        }

        input.value =

            `Which South African loyalty programmes ` +

            `could help me save money at ${retailer.name}? ` +

            `Explain possible benefits and conditions. ` +

            `Do not invent discounts or claim to have ` +

            `verified live offers.`;

        // Allow the user to review before sending.

        input.focus();

    }


    /* ==================================================
       15. CREATE PROGRAMME INFORMATION
       ================================================== */

    function createProgramme(programme) {

        const details = create(
            "div",
            "directory-note"
        );

        details.appendChild(

            create(
                "h4",
                "",
                programme.name
            )

        );

        const membership = create(

            "p",

            "",

            programme.membership === "free"

                ? "Free membership"

                : "Paid or eligible membership required"

        );

        membership.style.margin = "8px 0";

        details.appendChild(membership);


        /* WALLET STATUS */

        if (walletContains(programme)) {

            const saved = create(
                "span",
                "match-badge",
                "✓ IN YOUR WALLET"
            );

            saved.style.marginBottom = "10px";

            details.appendChild(saved);

        }


        /* BENEFITS */

        const benefits = create("ul");

        programme.benefits.forEach(benefit => {

            benefits.appendChild(
                create("li", "", benefit)
            );

        });

        details.appendChild(benefits);


        /* CONDITIONS */

        const note = create(
            "p",
            "",
            programme.note
        );

        note.style.marginTop = "10px";

        details.appendChild(note);


        /* PROVIDER WEBSITE */

        try {

            const url = new URL(programme.website);

            if (url.protocol === "https:") {

                const link = create(
                    "a",
                    "",
                    "View Official Programme →"
                );

                link.href = url.href;

                link.target = "_blank";

                link.rel = "noopener noreferrer";

                link.style.marginTop = "12px";

                details.appendChild(link);

            }

        } catch {

            // Ignore malformed website addresses.

        }

        return details;

    }


    /* ==================================================
       16. CREATE RETAILER CARD
       ================================================== */

    function createRetailerCard(retailer) {

        const card = create(
            "article",
            "recommendation-card"
        );

        const icon = create(
            "div",
            "category-icon",
            retailer.icon
        );

        icon.style.marginBottom = "0";

        const title = create(
            "h3",
            "",
            retailer.name
        );

        const category = create(
            "span",
            "directory-tag",
            retailer.category
        );

        category.style.alignSelf = "flex-start";

        card.append(
            icon,
            title,
            category
        );


        /* GET ASSOCIATED PROGRAMMES */

        const matches = getProgrammes(retailer);

        card.appendChild(

            create(
                "p",
                "",
                `${matches.length} associated ` +
                `programme${matches.length === 1 ? "" : "s"}`
            )

        );

        if (!matches.length) {

            card.appendChild(

                create(
                    "p",
                    "",
                    "No programme details are available " +
                    "in our current catalogue."
                )

            );

        }

        matches.forEach(programme => {

            card.appendChild(
                createProgramme(programme)
            );

        });


        /* ASK AI BUTTON */

        const aiButton = create(
            "button",
            "primary-button",
            "🤖 Ask RewardZA"
        );

        aiButton.type = "button";

        aiButton.style.marginTop = "auto";

        aiButton.addEventListener("click", () => {

            askAI(retailer);

        });

        card.appendChild(aiButton);

        return card;

    }


    /* ==================================================
       17. DISPLAY SEARCH RESULTS
       ================================================== */

    function renderResults() {

        const matches = findRetailers(
            search.value
        );

        results.replaceChildren();

        status.textContent =

            `${matches.length} ` +

            `retailer${matches.length === 1 ? "" : "s"} found`;

        if (!matches.length) {

            const empty = create(
                "div",
                "directory-empty"
            );

            empty.append(

                create(
                    "h3",
                    "",
                    "Retailer not found"
                ),

                create(
                    "p",
                    "",
                    "This retailer is not in our current " +
                    "catalogue. Try another search or " +
                    "ask RewardZA AI for guidance."
                )

            );

            const button = create(
                "button",
                "secondary-button",
                "Ask AI About This Retailer"
            );

            button.type = "button";

            button.style.marginTop = "16px";

            button.addEventListener("click", () => {

                askAI({
                    name: search.value.trim()
                });

            });

            empty.appendChild(button);

            results.appendChild(empty);

            return;

        }

        matches.forEach(retailer => {

            results.appendChild(
                createRetailerCard(retailer)
            );

        });

    }


    /* ==================================================
       18. LIVE SEARCH
       ================================================== */

    search.addEventListener(
        "input",
        renderResults
    );


    /* ==================================================
       19. WALLET SYNCHRONISATION
       ================================================== */

    window.addEventListener(
        "perkpilot:wallet-updated",
        renderResults
    );


    /* ==================================================
       20. INITIAL LOAD
       ================================================== */

    renderResults();

});


/* ==================================================
   END OF REWARDZA RETAILER LOOKUP
   ================================================== */
