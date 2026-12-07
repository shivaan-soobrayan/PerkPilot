
/* ==================================================
   REWARDZA
   Save and Share Comparisons
   Version 1.0
   ================================================== */

document.addEventListener("DOMContentLoaded", () => {

    "use strict";

    /* ==================================================
       01. CONFIGURATION
       ================================================== */

    const catalogue =
        typeof programmes !== "undefined" &&
        Array.isArray(programmes)
            ? programmes
            : [];

    const anchor =
        document.getElementById("savingsEstimator") ||
        document.getElementById("retailerLookup") ||
        document.getElementById("directory") ||
        document.getElementById("programmes");

    if (!anchor || document.getElementById("savedComparisons")) {
        return;
    }

    const KEY = "rewardza:saved-comparisons:v1";

    const MAX_SAVED = 20;

    const LIMIT = 3;

    const known = new Map(
        catalogue.map(p => [p.name, p])
    );

    const selected = new Set();


    /* ==================================================
       02. SAFE HTML ELEMENT GENERATOR
       ================================================== */

    function el(tag, cls, text) {

        const node = document.createElement(tag);

        if (cls) {
            node.className = cls;
        }

        if (text !== undefined) {
            node.textContent = text;
        }

        return node;

    }

    function button(text, handler, cls = "secondary-button") {

        const node = el("button", cls, text);

        node.type = "button";

        node.addEventListener("click", handler);

        return node;

    }


    /* ==================================================
       03. VALIDATE PROGRAMME NAMES
       ================================================== */

    function validNames(names) {

        if (!Array.isArray(names)) {
            return [];
        }

        return [...new Set(

            names.filter(name =>

                typeof name === "string" &&
                known.has(name)

            )

        )].slice(0, LIMIT);

    }


    /* PREVENT DUPLICATE COMPARISONS */

    function signature(names) {

        return JSON.stringify(
            [...names].sort()
        );

    }


    /* ==================================================
       04. LOCAL STORAGE MANAGEMENT
       ================================================== */

    function readSaved() {

        try {

            const raw = JSON.parse(
                localStorage.getItem(KEY) || "[]"
            );

            if (!Array.isArray(raw)) {
                return [];
            }

            const seen = new Set();

            return raw.flatMap(item => {

                const names = validNames(item?.names);

                const id = signature(names);

                if (names.length < 2 || seen.has(id)) {
                    return [];
                }

                seen.add(id);

                return [{ names }];

            }).slice(0, MAX_SAVED);

        } catch {

            return [];

        }

    }

    function writeSaved(items) {

        try {

            localStorage.setItem(
                KEY,
                JSON.stringify(items)
            );

            return true;

        } catch {

            announce(
                "Browser storage is unavailable. " +
                "Your changes could not be saved."
            );

            return false;

        }

    }


    /* ==================================================
       05. CREATE MAIN COMPARISON SECTION
       ================================================== */

    const section = el(
        "section",
        "advisor-section reward-directory"
    );

    section.id = "savedComparisons";

    const container = el(
        "div",
        "container"
    );

    const heading = el(
        "div",
        "section-heading"
    );

    heading.append(

        el(
            "span",
            "section-label",
            "REWARDZA COMPARE & SAVE"
        ),

        el(
            "h2",
            "",
            "Save and Share Comparisons"
        ),

        el(
            "p",
            "",
            "Choose two or three programmes, compare " +
            "their benefits and save or share your selection."
        )

    );


    /* ==================================================
       06. PROGRAMME SELECTION PANEL
       ================================================== */

    const panel = el(
        "div",
        "advisor-card directory-filter-panel"
    );

    const choices = el(
        "fieldset",
        "form-group"
    );

    choices.append(

        el(
            "legend",
            "",
            "Choose your programmes"
        )

    );

    const grid = el(
        "div",
        "interest-grid"
    );

    const inputs = new Map();


    /* CREATE PROGRAMME CHECKBOXES */

    catalogue.forEach(programme => {

        const label = el(
            "label",
            "interest-option"
        );

        const input = el("input");

        input.type = "checkbox";

        input.addEventListener("change", () => {

            if (
                input.checked &&
                selected.size < LIMIT
            ) {

                selected.add(programme.name);

            } else {

                selected.delete(programme.name);

            }

            refresh();

        });

        inputs.set(
            programme.name,
            input
        );

        label.append(

            input,

            el(
                "span",
                "",
                `${programme.icon || ""} ${programme.name}`
            )

        );

        grid.append(label);

    });

    choices.append(grid);


    /* ==================================================
       07. SELECTION COUNT AND STATUS
       ================================================== */

    const count = el(
        "p",
        "directory-result-count"
    );

    count.setAttribute(
        "role",
        "status"
    );

    const status = el(
        "p",
        "directory-note"
    );

    status.setAttribute(
        "role",
        "status"
    );

    status.hidden = true;

    function announce(text) {

        status.textContent = text;

        status.hidden = !text;

    }


    /* ==================================================
       08. COMPARISON ACTION BUTTONS
       ================================================== */

    const actions = el(
        "div",
        "directory-filter-actions"
    );

    const save = button(

        "Save Comparison",

        saveCurrent,

        "primary-button"

    );

    const share = button(

        "Share Comparison",

        shareCurrent

    );

    const clear = button(

        "Clear Selection",

        () => setSelection([])

    );


    /* IMPORT FROM PERSONALISED QUIZ */

    const importQuiz = button(

        "Use Quiz Comparison",

        () => {

            const names = readQuizSelection();

            if (names.length < 2) {

                announce(
                    "Select at least two programmes " +
                    "in your quiz results first."
                );

                return;

            }

            setSelection(names);

            announce(
                "Your quiz comparison has been imported."
            );

        }

    );

    actions.append(

        save,

        share,

        clear,

        importQuiz

    );


    /* ==================================================
       09. SHAREABLE LINK DISPLAY
       ================================================== */

    const shareBox = el(
        "div",
        "form-group"
    );

    shareBox.hidden = true;

    const shareLabel = el(
        "label",
        "",
        "Comparison link (copy and share)"
    );

    shareLabel.htmlFor = "savedShareLink";

    const shareInput = el(
        "input",
        "directory-search"
    );

    shareInput.id = "savedShareLink";

    shareInput.type = "url";

    shareInput.readOnly = true;

    shareBox.append(

        shareLabel,

        shareInput

    );

    panel.append(

        choices,

        count,

        actions,

        status,

        shareBox

    );


    /* ==================================================
       10. SIDE-BY-SIDE COMPARISON PREVIEW
       ================================================== */

    const comparison = el(

        "div",

        "advisor-card directory-filter-panel"

    );

    comparison.id = "savedComparisonPreview";

    comparison.hidden = true;


    /* ==================================================
       11. SAVED COMPARISONS LIBRARY
       ================================================== */

    const libraryHeading = el(
        "div",
        "section-heading"
    );

    libraryHeading.append(

        el(
            "h2",
            "",
            "My Saved Comparisons"
        ),

        el(
            "p",
            "",
            "Saved on this browser, not synced to an account."
        )

    );

    const library = el(

        "div",

        "recommendation-grid"

    );

    library.id = "savedComparisonList";


    /* ==================================================
       12. PRIVACY AND ACCURACY NOTICE
       ================================================== */

    const note = el(

        "p",

        "directory-disclaimer",

        "Only programme names are saved and shared " +

        "by this feature. No wallet balances or " +

        "quiz preferences are included. Comparisons " +

        "use the current reference catalogue; verify " +

        "benefits, fees and eligibility with providers."

    );


    /* ==================================================
       13. INSERT SECTION INTO HOMEPAGE
       ================================================== */

    container.append(

        heading,

        panel,

        comparison,

        libraryHeading,

        library,

        note

    );

    section.append(container);

    anchor.after(section);


    /* ==================================================
       14. AUTOMATIC NAVIGATION LINK
       ================================================== */

    const nav =
        document.querySelector(".nav-links");

    if (

        nav &&

        !nav.querySelector(
            'a[href="#savedComparisons"]'
        )

    ) {

        const link = el(
            "a",
            "",
            "Saved"
        );

        link.href = "#savedComparisons";

        const savingsLink = nav.querySelector(
            'a[href="#savingsEstimator"]'
        );

        if (savingsLink) {

            savingsLink.after(link);

        } else {

            nav.append(link);

        }

    }


    /* ==================================================
       15. IMPORT QUIZ COMPARISONS
       ================================================== */

    function readQuizSelection() {

        const checked = document.querySelectorAll(

            '#recommendationList input[type="checkbox"]:checked'

        );

        return validNames(

            Array.from(checked, input =>

                (input.getAttribute("aria-label") || "")

                    .replace(/^Compare /, "")

            )

        );

    }


    /* ==================================================
       16. RESTORE PROGRAMME SELECTION
       ================================================== */

    function setSelection(names) {

        selected.clear();

        validNames(names).forEach(name =>

            selected.add(name)

        );

        refresh();

    }


    /* ==================================================
       17. UPDATE COMPARISON INTERFACE
       ================================================== */

    function refresh() {

        announce("");

        shareBox.hidden = true;

        shareInput.value = "";


        /* UPDATE CHECKBOXES */

        inputs.forEach((input, name) => {

            input.checked = selected.has(name);

            input.disabled =

                selected.size >= LIMIT &&

                !input.checked;

        });


        /* UPDATE SELECTION COUNT */

        count.textContent =

            `${selected.size}/${LIMIT} selected. ` +

            "Choose at least two.";


        /* ENABLE OR DISABLE ACTIONS */

        save.disabled =

            selected.size < 2;

        share.disabled =

            selected.size < 2;

        clear.disabled =

            selected.size === 0;


        /* UPDATE COMPARISON TABLE */

        comparison.replaceChildren();

        comparison.hidden = selected.size < 2;

        if (!comparison.hidden) {

            if (typeof renderComparison === "function") {

                renderComparison(

                    [...selected].map(
                        name => known.get(name)
                    ),

                    comparison

                );

            } else {

                comparison.append(

                    el(

                        "p",

                        "",

                        "Comparison preview unavailable. " +

                        "Check script.js."

                    )

                );

            }

        }

    }


    /* ==================================================
       18. SAVE CURRENT COMPARISON
       ================================================== */

    function saveCurrent() {

        const names = [...selected];

        if (names.length < 2) {
            return;
        }

        const items = readSaved();


        /* PREVENT DUPLICATES */

        if (

            items.some(item =>

                signature(item.names) ===
                signature(names)

            )

        ) {

            announce(
                "This comparison is already saved."
            );

            return;

        }


        /* MAXIMUM SAVED COMPARISONS */

        if (items.length >= MAX_SAVED) {

            announce(
                "You have 20 saved comparisons. " +
                "Remove one before saving another."
            );

            return;

        }


        /* SAVE TO BROWSER */

        if (writeSaved([{ names }, ...items])) {

            renderLibrary();

            announce(
                "Comparison saved on this browser."
            );

        }

    }


    /* ==================================================
       19. RENDER SAVED COMPARISONS
       ================================================== */

    function renderLibrary() {

        const items = readSaved();

        library.replaceChildren();


        /* EMPTY LIBRARY */

        if (!items.length) {

            library.append(

                el(

                    "p",

                    "directory-empty",

                    "No saved comparisons yet."

                )

            );

            return;

        }


        /* CREATE SAVED COMPARISON CARDS */

        items.forEach(({ names }) => {

            const card = el(

                "article",

                "recommendation-card"

            );

            card.append(

                el(
                    "h3",
                    "",
                    names.join(" vs ")
                ),

                el(
                    "p",
                    "",
                    `${names.length} programmes`
                )

            );


            /* OPEN SAVED COMPARISON */

            const open = button(

                "Open Comparison",

                () => {

                    setSelection(names);

                    announce(
                        "Saved comparison opened."
                    );

                    panel.scrollIntoView({
                        block: "start"
                    });

                },

                "primary-button"

            );


            /* REMOVE SAVED COMPARISON */

            const remove = button(

                "Remove",

                () => {

                    const remaining =

                        readSaved().filter(item =>

                            signature(item.names) !==
                            signature(names)

                        );

                    if (writeSaved(remaining)) {

                        renderLibrary();

                        announce(
                            "Saved comparison removed."
                        );

                    }

                }

            );

            card.append(

                open,

                remove

            );

            library.append(card);

        });

    }


    /* ==================================================
       20. GENERATE SHAREABLE COMPARISON LINK
       ================================================== */

    async function shareCurrent() {

        if (selected.size < 2) {
            return;
        }


        /* REQUIRE A HOSTED OR LOCAL SERVER */

        if (!/^https?:$/.test(location.protocol)) {

            announce(
                "Open RewardZA through Live Server " +
                "or its hosted website to create a link."
            );

            return;

        }


        /* CREATE CLEAN SHARE URL */

        const url = new URL(

            location.origin + location.pathname

        );

        [...selected].forEach(name => {

            url.searchParams.append(
                "compare",
                name
            );

        });

        url.hash = "savedComparisons";


        /* SHOW GENERATED LINK */

        shareBox.hidden = false;

        shareInput.value = url.href;

        shareInput.focus();

        shareInput.select();


        /* LOCAL DEVELOPMENT WARNING */

        const local = [

            "localhost",

            "127.0.0.1",

            "[::1]"

        ].includes(location.hostname);

        const suffix = local

            ? " This local link only works where your " +
              "development server is reachable."

            : "";


        /* COPY TO CLIPBOARD */

        try {

            if (!navigator.clipboard?.writeText) {

                throw new Error(
                    "Clipboard unavailable"
                );

            }

            await navigator.clipboard.writeText(
                url.href
            );

            announce(

                "Comparison link copied." +

                suffix

            );

        } catch {

            announce(

                "Copy the displayed link manually." +

                suffix

            );

        }

    }


    /* ==================================================
       21. OPEN A SHARED COMPARISON
       ================================================== */

    function restoreShared() {

        const names =

            new URLSearchParams(location.search)

                .getAll("compare");

        if (!names.length) {
            return;
        }

        const valid = validNames(names);


        /* VALIDATE INCOMING SHARED LINK */

        if (valid.length < 2) {

            announce(
                "This shared link does not contain " +
                "two available programmes."
            );

            return;

        }


        /* RESTORE SHARED SELECTION */

        setSelection(valid);

        announce(

            "Shared comparison opened. " +

            "Save it if you want to keep it." +

            (
                valid.length !== names.length

                    ? " Some entries were ignored."

                    : ""
            )

        );


        /* NAVIGATE TO COMPARISON SECTION */

        if (location.hash === "#savedComparisons") {

            requestAnimationFrame(() => {

                section.scrollIntoView({

                    block: "start"

                });

            });

        }

    }


    /* ==================================================
       22. SYNCHRONISE BROWSER TABS
       ================================================== */

    window.addEventListener("storage", event => {

        if (

            event.key === KEY ||

            event.key === null

        ) {

            renderLibrary();

        }

    });


    /* ==================================================
       23. INITIALISE SAVED COMPARISONS
       ================================================== */

    refresh();

    renderLibrary();

    restoreShared();

});


/* ==================================================
   END OF REWARDZA SAVE AND SHARE COMPARISONS
   ================================================== */
