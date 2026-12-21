
/* ==========================================
   REWARDZA — SMART LOYALTY WALLET 2.0
   ========================================== */

const WALLET_STORAGE_KEY = "perkpilot_rewards_wallet_v1";

const PerkPilotWallet = {

    // Load and validate saved loyalty cards
    getAll() {
        try {
            const saved = localStorage.getItem(
                WALLET_STORAGE_KEY
            );

            if (!saved) return [];

            const accounts = JSON.parse(saved);

            if (!Array.isArray(accounts)) return [];

            // Migrate existing PerkPilot wallet records
            return accounts.map(account => ({
                id: account.id || crypto.randomUUID(),
                programme: account.programme || "",
                points: Number(account.points) || 0,
                cardNumber: account.cardNumber || "",
                barcode: account.barcode || "",
                memberName: account.memberName || "",
                tier: account.tier || "",
                balanceType: account.balanceType || "points",
                expiryDate: account.expiryDate || "",
                notes: account.notes || "",
                updatedAt: account.updatedAt || new Date().toISOString()
            }));

        } catch (error) {
            console.error("Wallet loading error:", error);
            return [];
        }
    },

    // Save all loyalty cards
    saveAll(accounts) {

        localStorage.setItem(
            WALLET_STORAGE_KEY,
            JSON.stringify(accounts)
        );

        window.dispatchEvent(
            new CustomEvent("perkpilot:wallet-updated", {
                detail: { accounts }
            })
        );
    },

    // Add a loyalty card
    add(programme, points, details = {}) {

        const name = String(programme).trim();
        const balance = Number(points);

        if (!name) {
            throw new Error("Enter a loyalty programme.");
        }

        if (!Number.isFinite(balance) || balance < 0) {
            throw new Error("Enter a valid balance.");
        }

        const accounts = this.getAll();

        const duplicate = accounts.some(account =>
            account.programme.toLowerCase() === name.toLowerCase()
        );

        if (duplicate) {
            throw new Error(
                "This programme is already in your wallet."
            );
        }

        const account = {
            id: crypto.randomUUID(),
            programme: name,
            points: balance,

            cardNumber: String(details.cardNumber || "").trim(),
            barcode: String(details.barcode || "").trim(),
            memberName: String(details.memberName || "").trim(),
            tier: String(details.tier || "").trim(),

            balanceType: details.balanceType || "points",
            expiryDate: details.expiryDate || "",
            notes: String(details.notes || "").trim(),

            updatedAt: new Date().toISOString()
        };

        accounts.push(account);

        this.saveAll(accounts);

        return account;
    },

    // Find a loyalty card
    find(programme) {

        const name = String(programme)
            .trim()
            .toLowerCase();

        return this.getAll().find(account =>
            account.programme.toLowerCase() === name
        ) || null;
    },

    // Update a loyalty card
    update(id, changes) {

        const accounts = this.getAll();

        const account = accounts.find(item => item.id === id);

        if (!account) {
            throw new Error("Loyalty card not found.");
        }

        if (typeof changes === "number" || typeof changes === "string") {
            changes = { points: changes };
        }

        const allowedFields = [
            "points",
            "cardNumber",
            "barcode",
            "memberName",
            "tier",
            "balanceType",
            "expiryDate",
            "notes"
        ];

        allowedFields.forEach(field => {
            if (Object.prototype.hasOwnProperty.call(changes, field)) {

                if (field === "points") {
                    const balance = Number(changes.points);

                    if (!Number.isFinite(balance) || balance < 0) {
                        throw new Error("Enter a valid balance.");
                    }

                    account.points = balance;

                } else {
                    account[field] = String(changes[field] ?? "").trim();
                }
            }
        });

        account.updatedAt = new Date().toISOString();

        this.saveAll(accounts);

        return account;
    },

    // Remove a loyalty card
    remove(id) {

        const accounts = this.getAll();

        const remaining = accounts.filter(
            account => account.id !== id
        );

        this.saveAll(remaining);
    },

    // Get wallet summary for AI recommendations
    getAISummary() {

        return this.getAll().map(account => ({
            programme: account.programme,
            points: account.points,
            balanceType: account.balanceType,
            tier: account.tier,
            expiryDate: account.expiryDate,
            notes: account.notes
        }));
    },

    // Get total number of saved cards
    getCount() {
        return this.getAll().length;
    },

    // Check whether a card exists
    has(programme) {
        return this.find(programme) !== null;
    },

    // Search cards by name
    search(query) {

        const term = String(query).trim().toLowerCase();

        if (!term) return this.getAll();

        return this.getAll().filter(account =>
            account.programme.toLowerCase().includes(term) ||
            account.cardNumber.toLowerCase().includes(term)
        );
    },

    // Clear all saved loyalty cards
    clear() {
        this.saveAll([]);
    }
};
