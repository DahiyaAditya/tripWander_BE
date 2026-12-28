const pool = require("../../db");
const logger = require("../../lib/logger");


class handlefunctionforDestination {

    createSlug(name, stateCode, countryCode) {
        return [name, stateCode, countryCode]
            .filter(Boolean)
            .join("-")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");
    }


    buildDestinationValues(item) {
        return [
            this.createSlug(item.name, item.state_code, item.country_code),
            "geoapify",
            item.place_id,
            item.name,
            item.formatted,
            item.city || null,
            item.state || null,
            item.state_code || null,
            item.country || null,
            item.country_code?.toLowerCase() || null,
            item.lat ?? null,
            item.lon ?? null,
            item.result_type || null,
            item.timezone?.name || null
        ];
    }

    formatGeoapifyResults(results = []) {
        if (!Array.isArray(results)) {
            return [];
        }
        console.log("res", results)
        return results.map((item) => {
            const name = item.name || item.city || item.address_line1 || "";
            const slug = this.createSlug(name, item.state_code, item.country_code);

            return {
                id: null,
                place_id: null,
                provider: "geoapify",
                provider_place_id: item.place_id || null,
                slug,
                formatted: item.formatted || "",
                state: item.state || null,
                state_code: item.state_code || "",
                name: item.name || "",
                city: item.city || null,
                country: item.country || null,
                country_code: item.country_code || "",
                lat: item.lat ?? null,
                lon: item.lon ?? null,
                result_type: item.result_type || null,
                timezone: item.timezone?.name || null,
                country_code: item.country_code || null,
            };
        });
    }
}

class manageDestination {
    constructor() {
        this.destinationHandler = new handlefunctionforDestination();
    }

    static getInstance() {
        if (!this._instance) {
            this._instance = new manageDestination();
        }

        return this._instance;
    }

    async searchDestinationsInDB(searchQuery) {
        const normalized = searchQuery.trim().toLowerCase();

        if (!normalized) {
            return [];
        }

        const query = `
        SELECT *
        FROM destinations
        WHERE LOWER(name) LIKE $1 || '%'
        ORDER BY name ASC
        LIMIT 5;    
        `;

        const { rows } = await pool.query(query, [normalized]);
        return rows;
    }
}


module.exports = {
    manageDestination,
    handlefunctionforDestination
};