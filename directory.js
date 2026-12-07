
/* ==================================================
   REWARDZA
   Loyalty Programme Directory
   Version 1.0
   ================================================== */

document.addEventListener("DOMContentLoaded", () => {

    "use strict";


    /* ==================================================
       01. LOAD EXISTING PROGRAMME CATALOGUE
       ================================================== */

    const catalogue =
        typeof programmes !== "undefined" &&
        Array.isArray(programmes)
            ? programmes
            : [];

    const categories =
        document.getElementById("programmes");

    if (!categories) {
        return;
    }

    if (document.getElementById("directory")) {
        return;
    }


    /* ==================================================
       02. DISPLAY LABELS
       ================================================== */

    const categoryLabels = {

        movies: "Entertainment",

        food: "Food & Dining",

        groceries: "Groceries",

        shopping: "Shopping & Retail",

        travel: "Travel",

        fitness: "Fitness & Wellness"

    };

    const rewardLabels = {

        discounts: "Discounts",

        points: "Points",

        cashback: "Cashback",

        experiences: "Experiences",

        freebies: "Free rewards"

    };


    /* ==================================================
       03. CREATE SAFE HTML ELEMENTS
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
       04. CREATE DIRECTORY SECTION
       ================================================== */

    const directory = create(
        "section",
        "advisor-section reward-directory"
    );

    directory.id = "directory";

    const container = create("div", "container");

    const heading = create("div", "section-heading");

    heading.append(

        create(
            "span",
            "section-label",
            "REWARDZA PROGRAMME DIRECTORY"
        ),

        create(
            "h2",
            "",
            "Explore Loyalty Programmes"
        ),

        create(
            "p",
            "",
            "Discover South African loyalty programmes, " +
            "explore their benefits and find rewards " +
            "that fit your everyday lifestyle."
        )

    );

    container.appendChild(heading);


    /* ==================================================
       05. SEARCH AND FILTER PANEL
       ================================================== */

    const filterPanel = create(
        "div",
        "advisor-card directory-filter-panel"
    );

    const searchGroup = create("div", "form-group");

    const searchLabel = create(
        "label",
        "",
        "Search loyalty programmes"
    );

    searchLabel.htmlFor = "directorySearch";

    const search = create(
        "input",
        "directory-search"
    );

    search.id = "directorySearch";

    search.type = "search";

    search.placeholder =
        "Search by name, category or benefit...";

    search.autocomplete = "off";

    search.maxLength = 150;

    searchGroup.append(
        searchLabel,
        search
    );


    /* ==================================================
       06. FILTER GENERATOR
       ================================================== */

    function createFilter(id, label, options) {

        const group = create(
            "div",
            "form-group"
        );

        const fieldLabel = create(
            "label",
            "",
            label
        );

        fieldLabel.htmlFor = id;

        const select = create("select");

        select.id = id;

        options.forEach(([value, text]) => {

            const option = create(
                "option",
                "",
                text
            );

            option.value = value;

            select.appendChild(option);

        });

        group.append(
            fieldLabel,
            select
        );

        return {
            group,
            select
        };

    }


    /* ==================================================
       07. CATEGORY FILTER
       ================================================== */

    const categoryFilter = createFilter(

        "directoryCategory",

        "Reward category",

        [
            ["all", "All categories"],
            ...Object.entries(categoryLabels)
        ]

    );


    /* ==================================================
       08. MEMBERSHIP FILTER
       ================================================== */

    const membershipFilter = createFilter(

        "directoryMembership",

        "Membership type",

        [
            ["all", "All memberships"],
            ["free", "Free programmes"],
            ["paid", "Paid / eligible memberships"]
        ]

    );


    /* ==================================================
       09. REWARD TYPE FILTER
       ================================================== */

    const rewardFilter = createFilter(

        "directoryReward",

        "Reward type",

        [
            ["all", "All reward types"],
            ...Object.entries(rewardLabels)
        ]

    );


    /* ==================================================
       10. SORTING FILTER
       ================================================== */

    const sortFilter = createFilter(

        "directorySort",

        "Sort programmes",

        [
            ["az", "Name: A–Z"],
            ["za", "Name: Z–A"],
            ["free", "Free memberships first"]
        ]

    );


    /* ==================================================
       11. BUILD FILTER GRID
       ================================================== */

    const filterGrid = create(
        "div",
        "directory-filter-grid"
    );

    filterGrid.append(

        categoryFilter.group,

        membershipFilter.group,

        rewardFilter.group,

        sortFilter.group

    );


    /* ==================================================
       12. FILTER ACTIONS
       ================================================== */

    const filterActions = create(
        "div",
        "directory-filter-actions"
    );

    const resultCount = create(
        "p",
        "directory-result-count"
    );

    resultCount.setAttribute(
        "role",
        "status"
    );

    const resetButton = create(

        "button",

        "secondary-button",

        "Reset filters"

    );

    resetButton.type = "button";

    filterActions.append(

        resultCount,

        resetButton

    );

    filterPanel.append(

        searchGroup,

        filterGrid,

        filterActions

    );

    container.appendChild(filterPanel);


    /* ==================================================
       13. DIRECTORY RESULTS AREA
       ================================================== */

    const results = create(

        "div",

        "recommendation-grid directory-results"

    );

    results.id = "directoryResults";

    container.appendChild(results);


    /* ==================================================
       14. INFORMATION DISCLAIMER
       ================================================== */

    const disclaimer = create(

        "p",

        "directory-disclaimer",

        "RewardZA is an independent rewards discovery " +
        "platform. Programme information is provided " +
        "for guidance and has not been live-verified. " +
        "Always confirm current benefits, costs and " +
        "eligibility with the official provider."

    );

    container.appendChild(disclaimer);

    directory.appendChild(container);


    /* ==================================================
       15. INSERT DIRECTORY INTO HOMEPAGE
       ================================================== */

    categories.after(directory);


    /* ==================================================
       16. ADD NAVIGATION LINK
       ================================================== */

    const navigation =
        document.querySelector(".nav-links");

    if (
        navigation &&
        !navigation.querySelector('a[href="#directory"]')
    ) {

        const link = create(

            "a",

            "",

            "Directory"

        );

        link.href = "#directory";

        const rewardsLink =
            navigation.querySelector(
                'a[href="#programmes"]'
            );

        if (rewardsLink) {

            rewardsLink.after(link);

        } else {

            navigation.appendChild(link);

        }

    }


    /* ==================================================
       17. FILTER PROGRAMMES
       ================================================== */

    function getFilteredProgrammes() {

        const query =
            search.value.toLowerCase().trim();

        const category =
            categoryFilter.select.value;

        const membership =
            membershipFilter.select.value;

        const reward =
            rewardFilter.select.value;

        const sorting =
            sortFilter.select.value;

        const filtered = catalogue.filter(programme => {

            const searchableText = [

                programme.name,

                programme.description,

                programme.membership,

                ...programme.benefits,

                ...programme.interests.map(
                    value => categoryLabels[value] || value
                ),

                ...programme.priorities.map(
                    value => rewardLabels[value] || value
                )

            ].join(" ").toLowerCase();


            /* SEARCH MATCH */

            const searchMatches =

                !query ||

                searchableText.includes(query);


            /* CATEGORY MATCH */

            const categoryMatches =

                category === "all" ||

                programme.interests.includes(category);


            /* MEMBERSHIP MATCH */

            const membershipMatches =

                membership === "all" ||

                programme.membership === membership;


            /* REWARD TYPE MATCH */

            const rewardMatches =

                reward === "all" ||

                programme.priorities.includes(reward);


            return (

                searchMatches &&

                categoryMatches &&

                membershipMatches &&

                rewardMatches

            );

        });


        /* ALPHABETICAL SORTING */

        filtered.sort((a, b) => {

            if (sorting === "za") {

                return b.name.localeCompare(a.name);

            }

            if (sorting === "free") {

                const aFree =
                    a.membership === "free" ? 0 : 1;

                const bFree =
                    b.membership === "free" ? 0 : 1;

                return (

                    aFree - bFree ||

                    a.name.localeCompare(b.name)

                );

            }

            return a.name.localeCompare(b.name);

        });

        return filtered;

    }


    /* ==================================================
       18. GENERATE PROGRAMME CARDS
       ================================================== */

    function createProgrammeCard(programme) {

        const card = create(

            "article",

            "recommendation-card"

        );


        /* MEMBERSHIP BADGE */

        const badge = create(

            "span",

            "match-badge",

            programme.membership === "free"

                ? "FREE MEMBERSHIP"

                : "PAID / ELIGIBILITY REQUIRED"

        );

        if (programme.membership !== "free") {

            badge.style.color = "#fbbf24";

            badge.style.background =
                "rgba(251,191,36,0.08)";

            badge.style.borderColor =
                "rgba(251,191,36,0.25)";

        }


        /* PROGRAMME ICON */

        const icon = create(

            "div",

            "category-icon",

            programme.icon

        );

        icon.style.marginBottom = "0";


        /* PROGRAMME NAME */

        const title = create(

            "h3",

            "",

            programme.name

        );


        /* DESCRIPTION */

        const description = create(

            "p",

            "",

            programme.description

        );


        /* CATEGORY TAGS */

        const tags = create(

            "div",

            "directory-tags"

        );

        programme.interests.forEach(interest => {

            tags.appendChild(

                create(

                    "span",

                    "directory-tag",

                    categoryLabels[interest] || interest

                )

            );

        });


        /* BENEFITS */

        const benefitsTitle = create(

            "h4",

            "",

            "Benefits to explore"

        );

        const benefits = create("ul");

        programme.benefits.forEach(benefit => {

            benefits.appendChild(

                create("li", "", benefit)

            );

        });


        /* CONDITIONS */

        const note = create(

            "p",

            "directory-note",

            programme.note

        );


        /* BUILD PROGRAMME CARD */

        card.append(

            badge,

            icon,

            title,

            description,

            tags,

            benefitsTitle,

            benefits,

            note

        );


        /* OFFICIAL PROVIDER LINK */

        try {

            const url = new URL(programme.website);

            if (url.protocol === "https:") {

                const link = create(

                    "a",

                    "",

                    "Visit Provider Website →"

                );

                link.href = url.href;

                link.target = "_blank";

                link.rel = "noopener noreferrer";

                card.appendChild(link);

            }

        } catch {

            // Do not display malformed links.

        }

        return card;

    }


    /* ==================================================
       19. RENDER DIRECTORY RESULTS
       ================================================== */

    function renderDirectory() {

        const filtered =
            getFilteredProgrammes();

        results.replaceChildren();

        resultCount.textContent =

            `Showing ${filtered.length} of ` +

            `${catalogue.length} programmes`;


        /* EMPTY RESULTS */

        if (!filtered.length) {

            const empty = create(

                "div",

                "directory-empty"

            );

            empty.append(

                create(

                    "h3",

                    "",

                    "No programmes found"

                ),

                create(

                    "p",

                    "",

                    catalogue.length

                        ? "Try a different search or reset your filters."

                        : "The programme catalogue is currently unavailable."

                )

            );

            results.appendChild(empty);

            return;

        }


        /* GENERATE MATCHING PROGRAMMES */

        filtered.forEach(programme => {

            results.appendChild(

                createProgrammeCard(programme)

            );

        });

    }


    /* ==================================================
       20. LIVE SEARCH AND FILTER EVENTS
       ================================================== */

    search.addEventListener(

        "input",

        renderDirectory

    );

    [

        categoryFilter.select,

        membershipFilter.select,

        rewardFilter.select,

        sortFilter.select

    ].forEach(select => {

        select.addEventListener(

            "change",

            renderDirectory

        );

    });


    /* ==================================================
       21. RESET FILTERS
       ================================================== */

    resetButton.addEventListener("click", () => {

        search.value = "";

        categoryFilter.select.value = "all";

        membershipFilter.select.value = "all";

        rewardFilter.select.value = "all";

        sortFilter.select.value = "az";

        renderDirectory();

        search.focus();

    });


    /* ==================================================
       22. INITIAL DIRECTORY LOAD
       ================================================== */

    renderDirectory();

});


/* ==================================================
   END OF REWARDZA PROGRAMME DIRECTORY
   ================================================== */
