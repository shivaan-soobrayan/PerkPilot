
/* ==================================================
   REWARDZA — ASK REWARDZA AI
   Intelligent Loyalty Rewards Assistant
   Version 3.0
   ================================================== */

document.addEventListener("DOMContentLoaded", () => {

    "use strict";

    const byId = id => document.getElementById(id);

    const toggle = byId("chatbotToggle");
    const panel = byId("chatbotWindow");
    const close = byId("closeChatbot");
    const form = byId("chatbotForm");
    const input = byId("chatbotInput");
    const messages = byId("chatbotMessages");
    const walletAskAI = byId("walletAskAI");

    if (![toggle, panel, close, form, input, messages].every(Boolean)) {
        return;
    }


    /* ==================================================
       01. AUTOMATIC SERVER CONFIGURATION
       ================================================== */

    const isLocal = [
        "localhost",
        "127.0.0.1",
        "[::1]"
    ].includes(window.location.hostname);

    const AI_URL = isLocal
        ? "http://127.0.0.1:8000/chat"
        : "https://perkpilot-dbht.onrender.com/chat";

    const TIMEOUT_MS = 120000;
    const MAX_HISTORY = 8;
    const MAX_MESSAGE_LENGTH = 6000;

    const catalogue =
        typeof programmes !== "undefined"
            ? programmes
            : [];

    const send = form.querySelector('button[type="submit"]');

    input.maxLength = MAX_MESSAGE_LENGTH;


    /* ==================================================
       02. CHATBOT STATE
       ================================================== */

    let busy = false;
    let previousInterests = [];
    let freeOnly = false;
    let conversationHistory = [];
    let previousCloudFailure = false;


    /* ==================================================
       03. OPEN AND CLOSE CHATBOT
       ================================================== */

    function setOpen(open) {

        panel.hidden = !open;

        toggle.setAttribute(
            "aria-expanded",
            String(open)
        );

        if (open) {
            if (!input.disabled) {
                input.focus();
            }
        } else {
            toggle.focus();
        }
    }

    toggle.addEventListener(
        "click",
        () => setOpen(panel.hidden)
    );

    close.addEventListener(
        "click",
        () => setOpen(false)
    );

    panel.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            setOpen(false);
        }
    });


    /* ==================================================
       04. SAFE MESSAGE RENDERING
       ================================================== */

    function addMessage(text, sender = "bot", links = []) {

        const node = document.createElement("div");

        node.className =
            sender === "user"
                ? "user-message"
                : "bot-message";

        // Prevent HTML and script injection.
        node.textContent = text;

        links.forEach(programme => {

            try {

                const url = new URL(programme.website);

                if (url.protocol !== "https:") {
                    return;
                }

                const link = document.createElement("a");

                link.href = url.href;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                link.textContent = "🔗 " + programme.name;

                link.style.display = "block";
                link.style.marginTop = "8px";

                node.appendChild(link);

            } catch {
                // Ignore invalid URLs.
            }
        });

        messages.appendChild(node);
        messages.scrollTop = messages.scrollHeight;

        return node;
    }


    /* ==================================================
       05. CONVERSATION HISTORY
       ================================================== */

    function isWalletMessage(text) {

        return /my existing loyalty programmes and balances are:|\bmy (?:points|balance|wallet)\b|\b(?:redeem|spend|use)\s+(?:my|\d)/i
            .test(text);
    }

    function rememberConversation(userMessage, aiReply) {

        // Wallet messages are sent when requested,
        // but are not retained in cloud chat history.

        if (isWalletMessage(userMessage)) {
            return;
        }

        conversationHistory.push({
            role: "user",
            content: userMessage.slice(0, MAX_MESSAGE_LENGTH)
        });

        conversationHistory.push({
            role: "assistant",
            content: aiReply.slice(0, MAX_MESSAGE_LENGTH)
        });

        // Keep the last four complete exchanges.
        conversationHistory = conversationHistory.slice(-MAX_HISTORY);
    }


    /* ==================================================
       06. INTEREST DETECTION
       ================================================== */

    const patterns = {

        movies:
            /\b(movies?|cinema|films?|ster.kinekor|sk club)\b/i,

        food:
            /\b(food|restaurants?|dining|coffee|burgers?|takeaways?|spur|starbucks)\b/i,

        groceries:
            /\b(grocer(?:ies)?|supermarkets?|checkers|pick n pay|smart shopper)\b/i,

        shopping:
            /\b(shop(?:ping)?|retail|beauty|pharmacy|clicks|clothes|clothing)\b/i,

        travel:
            /\b(travel|flights?|airlines?|holidays?|flying|voyager|air miles|lounges?)\b/i,

        fitness:
            /\b(gym|fitness|exercise|workouts?|wellness)\b/i

    };

    function detectInterests(text) {

        return Object.keys(patterns)
            .filter(key => patterns[key].test(text));

    }


    /* ==================================================
       07. PROGRAMME NAME RECOGNITION
       ================================================== */

    const aliases = [

        /ster.kinekor|sk club/i,
        /vitality|discovery/i,
        /\bstarbucks\b/i,
        /\bspur\b/i,
        /smart shopper|pick n pay/i,
        /\bclicks\b/i,
        /xtra savings|checkers/i,
        /\bvoyager\b/i

    ];

    function findNamedProgrammes(text) {

        return catalogue.filter(programme =>

            text.toLowerCase().includes(
                programme.name.toLowerCase()
            ) ||

            aliases.some(pattern =>
                pattern.test(text) &&
                pattern.test(programme.name)
            )

        );
    }


    /* ==================================================
       08. MEMBERSHIP PREFERENCES
       ================================================== */

    const freePattern =
        /\b(free (?:programmes?|memberships?|only|ones)|only free|no (?:membership )?fees?|without paying)\b|^free[.!?]?$/i;

    const paidPattern =
        /\b(paid (?:is fine|programmes?|memberships?)|willing to pay|include paid|any membership)\b/i;

    function rememberPreferences(text) {

        if (isWalletMessage(text)) {
            return;
        }

        const interests = detectInterests(text);

        if (interests.length) {
            previousInterests = interests;
        }

        if (freePattern.test(text)) {
            freeOnly = true;
        } else if (paidPattern.test(text)) {
            freeOnly = false;
        }
    }

    function membershipLabel(programme) {

        return programme.membership === "free"
            ? "Free membership"
            : "Paid or eligible membership required";

    }


    /* ==================================================
       09. LOCAL RECOMMENDATION ENGINE
       ================================================== */

    function recommendProgrammes(interests) {

        return catalogue

            .filter(programme =>

                (!freeOnly ||
                    programme.membership === "free") &&

                programme.interests.some(
                    interest => interests.includes(interest)
                )

            )

            .map(programme => ({

                ...programme,

                matchCount: programme.interests.filter(
                    interest => interests.includes(interest)
                ).length

            }))

            .sort((a, b) =>
                b.matchCount - a.matchCount ||
                a.name.localeCompare(b.name)
            )

            .slice(0, 4);

    }


    /* ==================================================
       10. BUILT-IN FALLBACK ADVISOR
       ================================================== */

    function fallback(text) {

        const answer = (text, links = []) => ({
            text,
            links
        });

        const query = text.trim();


        /* GREETINGS */

        if (
            /^(hi|hello|hey|howzit|sup|yo)[!.\s]*$/i
                .test(query)
        ) {

            return answer(

                "Welcome to RewardZA! 👋\n\n" +

                "I'm your South African loyalty rewards " +
                "advisor. I can help you discover rewards, " +
                "compare programmes and understand " +
                "your loyalty benefits.\n\n" +

                "What interests you?"

            );
        }


        /* THANK YOU */

        if (
            /^(thanks|thank you|cheers)[!.\s]*$/i
                .test(query)
        ) {

            return answer(

                "You're welcome! 💜\n\n" +
                "Happy to help you make every rand count."

            );
        }


        /* SMART WALLET REQUESTS */

        if (isWalletMessage(query)) {

            return answer(

                "I cannot verify your reward balance or " +
                "redemption eligibility in built-in mode.\n\n" +

                "Use Explore My Rewards in your wallet " +
                "to find potentially suitable programmes.\n\n" +

                "Check the provider's official app for " +
                "current redemption rates, minimum balances " +
                "and eligibility requirements."

            );
        }


        /* SPECIFIC PROGRAMME LOOKUP */

        const named = findNamedProgrammes(query);

        if (named.length) {

            const reply = named.map(programme =>

                `${programme.icon} ${programme.name}\n\n` +

                `${programme.description}\n\n` +

                `Membership: ${membershipLabel(programme)}\n\n` +

                "Benefits to explore:\n" +

                programme.benefits
                    .map(benefit => "• " + benefit)
                    .join("\n") +

                `\n\nConditions: ${programme.note}`

            ).join("\n\n--------------------\n\n");

            return answer(

                reply +

                "\n\nAlways verify current benefits, " +
                "costs and eligibility with the provider.",

                named

            );
        }


        /* PERSONALISED RECOMMENDATIONS */

        const interests = detectInterests(query);

        const membershipFollowUp =
            freePattern.test(query) ||
            paidPattern.test(query);

        if (interests.length || membershipFollowUp) {

            const chosen = interests.length
                ? interests
                : previousInterests;

            if (!chosen.length && !freeOnly) {

                return answer(

                    "Which rewards interest you?\n\n" +
                    "🎬 Movies\n" +
                    "🍔 Food and dining\n" +
                    "🛒 Groceries\n" +
                    "🛍️ Shopping\n" +
                    "✈️ Travel\n" +
                    "💪 Fitness"

                );
            }

            const matches = chosen.length
                ? recommendProgrammes(chosen)
                : catalogue
                    .filter(p => p.membership === "free")
                    .slice(0, 4);

            if (!matches.length) {

                return answer(

                    "No suitable programmes were found " +
                    "in our current catalogue.\n\n" +

                    "Try another category or change " +
                    "your membership preference."

                );
            }

            let reply =
                "Here are some programmes worth exploring:\n\n";

            matches.forEach((programme, index) => {

                reply +=

                    `${index + 1}. ` +
                    `${programme.icon} ${programme.name}\n` +
                    `${programme.description}\n` +
                    `${membershipLabel(programme)}\n\n`;

            });

            reply +=

                "These recommendations are based on " +
                "our reference catalogue, not live offers. " +
                "Savings and eligibility are not guaranteed.";

            return answer(reply, matches);

        }


        /* MEMBERSHIP COSTS */

        if (
            /\b(cost|price|fees?|expensive)\b/i
                .test(query)
        ) {

            return answer(

                "Some loyalty programmes are free, " +
                "while others require paid or eligible " +
                "memberships.\n\n" +

                "Tell me which programme you mean. " +
                "Current fees must be verified with " +
                "the official provider."

            );
        }


        /* EXPLAIN REWARD TYPES */

        if (
            /\b(points|cashback|discounts|vouchers|miles)\b/i
                .test(query)
        ) {

            return answer(

                "Here's how different rewards work:\n\n" +

                "⭐ Points: Earn rewards through qualifying activity.\n\n" +

                "💰 Cashback: Receive qualifying value back.\n\n" +

                "🏷️ Discounts: Pay less for eligible purchases.\n\n" +

                "🎟️ Vouchers: Use specific offers subject to conditions.\n\n" +

                "✈️ Miles: Travel-related rewards that may be " +
                "redeemed according to airline programme rules.\n\n" +

                "Different programmes' points and miles " +
                "are not directly comparable."

            );
        }


        /* REGISTRATION INFORMATION */

        if (
            /\b(join|register|sign up|apply)\b/i
                .test(query)
        ) {

            return answer(

                "You can register through a loyalty " +
                "programme's official website or app.\n\n" +

                "Tell me which programme you want to join " +
                "and I'll look it up in our catalogue."

            );
        }


        /* DEFAULT RESPONSE */

        return answer(

            "I specialise in South African loyalty " +
            "and rewards programmes.\n\n" +

            "Try asking:\n\n" +
            "• Which rewards are good for groceries?\n" +
            "• Compare Smart Shopper and Xtra Savings.\n" +
            "• Which loyalty programmes are free?\n" +
            "• How do reward points work?\n\n" +

            "What would you like to explore?"

        );

    }


    /* ==================================================
       11. SUGGESTED AI QUESTIONS
       ================================================== */

    const suggestions = document.createElement("div");

    Object.assign(suggestions.style, {

        display: "flex",
        flexWrap: "wrap",
        gap: "6px",
        padding: "8px 14px",
        flexShrink: "0"

    });

    const suggestedQuestions = [

        "Best grocery rewards?",
        "Compare cinema programmes",
        "Free loyalty programmes",
        "How do points work?"

    ];

    suggestedQuestions.forEach(question => {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "secondary-button";
        button.textContent = question;

        Object.assign(button.style, {

            padding: "5px 9px",
            minHeight: "30px",
            fontSize: "11px"

        });

        button.addEventListener("click", () => {

            if (busy) return;

            input.value = question;
            input.focus();

        });

        suggestions.appendChild(button);

    });

    form.before(suggestions);


    /* ==================================================
       12. CLEAR CONVERSATION BUTTON
       ================================================== */

    const chatControls = document.createElement("div");

    Object.assign(chatControls.style, {

        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "8px",
        padding: "8px 14px",
        borderBottom: "1px solid var(--border)",
        flexShrink: "0"

    });

    const connectionStatus = document.createElement("span");

    connectionStatus.textContent = isLocal
        ? "Local server"
        : "Cloud server";

    connectionStatus.style.fontSize = "11px";
    connectionStatus.style.color = "var(--muted)";
    connectionStatus.setAttribute("role", "status");

    const clearButton = document.createElement("button");

    clearButton.type = "button";
    clearButton.className = "secondary-button";
    clearButton.textContent = "Clear chat";

    Object.assign(clearButton.style, {

        fontSize: "11px",
        padding: "5px 9px",
        minHeight: "30px"

    });

    chatControls.append(
        connectionStatus,
        clearButton
    );

    messages.before(chatControls);

    clearButton.addEventListener("click", () => {

        if (busy) return;

        conversationHistory = [];
        previousInterests = [];
        freeOnly = false;
        previousCloudFailure = false;

        messages.replaceChildren();
        input.value = "";

        addMessage(

            "Welcome to RewardZA! 👋\n\n" +

            "Your previous conversation has been cleared " +
            "from this page.\n\n" +

            "How can I help you today?"

        );

        input.focus();

    });


    /* ==================================================
       13. PRIVACY NOTICE
       ================================================== */

    const privacyNotice = document.createElement("p");

    privacyNotice.textContent =

        "AI requests may include the last four chat exchanges. " +
        "Avoid sharing passwords, IDs or banking details.";

    Object.assign(privacyNotice.style, {

        color: "var(--muted)",
        fontSize: "10px",
        lineHeight: "1.5",
        padding: "4px 14px 10px",
        flexShrink: "0"

    });

    form.before(privacyNotice);


    /* ==================================================
       14. CHATBOT BUSY STATE
       ================================================== */

    function setBusy(value) {

        busy = value;

        input.disabled = value;
        clearButton.disabled = value;

        if (send) {
            send.disabled = value;
        }

        if (walletAskAI) {
            walletAskAI.disabled = value;
        }

        suggestions.querySelectorAll("button")
            .forEach(button => {
                button.disabled = value;
            });

    }


    /* ==================================================
       15. SEND MESSAGE TO REWARDZA AI
       ================================================== */

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const text = input.value.trim();

        if (!text || busy) {
            return;
        }


        /* VALIDATE MESSAGE LENGTH */

        if (text.length > MAX_MESSAGE_LENGTH) {

            addMessage(

                "Your message is too long. " +
                "Please shorten it and try again."

            );

            return;
        }


        /* REMEMBER USER PREFERENCES */

        rememberPreferences(text);


        /* DISPLAY USER MESSAGE */

        addMessage(text, "user");

        input.value = "";

        setBusy(true);


        /* SHOW LOADING INDICATOR */

        const loading = addMessage(
            "🤖 RewardZA AI is thinking…"
        );

        connectionStatus.textContent = "Connecting…";


        /* CONFIGURE CONNECTION TIMEOUT */

        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            TIMEOUT_MS
        );


        /* ==================================================
           16. CLOUD AI REQUEST
           ================================================== */

        try {

            const response = await fetch(AI_URL, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    message: text,
                    history: conversationHistory

                }),

                signal: controller.signal

            });


            /* CHECK SERVER RESPONSE */

            if (!response.ok) {

                throw new Error(
                    `Server returned HTTP ${response.status}`
                );

            }

            const data = await response.json();

            if (
                typeof data.reply !== "string" ||
                !data.reply.trim()
            ) {

                throw new Error(
                    "Invalid AI response"
                );

            }

            const reply = data.reply.trim();


            /* STORE CONVERSATION CONTEXT */

            rememberConversation(text, reply);


            /* DISPLAY AI RESPONSE */

            loading.remove();

            if (previousCloudFailure) {

                addMessage(

                    "AI connection restored. Earlier built-in " +
                    "advisor replies may not be included " +
                    "in my cloud conversation context."

                );

                previousCloudFailure = false;

            }

            addMessage(reply, "bot");

            connectionStatus.textContent = "AI connected";

        }


        /* ==================================================
           17. FALLBACK IF AI IS UNAVAILABLE
           ================================================== */

        catch (error) {

            loading.remove();

            previousCloudFailure = true;

            connectionStatus.textContent = "Built-in advisor";

            const result = fallback(text);

            const notice = error.name === "AbortError"
                ? "The AI request timed out."
                : "The cloud AI service is unavailable.";

            addMessage(

                "⚠️ " + notice + "\n\n" +

                "Using the built-in RewardZA advisor.\n\n" +

                result.text,

                "bot",

                result.links

            );

        }


        /* ==================================================
           18. RESET CHATBOT CONTROLS
           ================================================== */

        finally {

            clearTimeout(timeout);

            loading.remove();

            setBusy(false);

            if (!panel.hidden) {
                input.focus();
            }

        }

    });

});


/* ==================================================
   END OF ASK REWARDZA AI
   VERSION 3.0
   ================================================== */
