const pool = require("../../db");
const logger = require("../../lib/logger");



class managePlacesAutoComplete {
    constructor() {
        this._instance = null
    }

    static getInstance() {
        if (!this._instance) {
            this._instance = new managePlacesAutoComplete();
        }

        return this._instance;
    }

    async fetchingAutocompleteFromDB(searchText, limit = 5) {
        logger.info(`fetching data for ${searchText} from DB`)


        const query = searchText.trim();

        const sql = `
        SELECT
            id,
            place_id,
            destination_place_id,
            provider,
            provider_place_id,
            name,
            details
        FROM destination_places
        WHERE name ILIKE $1
           OR details->>'formatted' ILIKE $1
           OR details->>'city' ILIKE $1
           OR details->>'suburb' ILIKE $1
        LIMIT $2;
    `;

        const values = [
            `%${query}%`, // $1: matches anywhere
            Number(limit) // $2: max results
        ];

        try {
            const { rows } = await pool.query(sql, values);
            console.log(">>", rows)
            return rows;
        } catch (error) {
            logger.error(
                `Error fetching autocomplete places from DB for "${query}": ${error.message}`
            );
            throw error;
        }
    }
}

module.exports = { managePlacesAutoComplete }