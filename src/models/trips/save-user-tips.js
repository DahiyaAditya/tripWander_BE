const pool = require("../../db");
const logger = require("../../lib/logger");

class manageTripsPerUser {
    constructor() {
        this._instance = null
    }
    static getInstance() {
        if (!this._instance) {
            this._instance = new manageTripsPerUser()
        }
        return this._instance;
    }

    async handleSavingDestinationIntoDB(data) {
        logger.info("Got Geoapify data, saving destination in DB");

        // Expect a single object where place_id is empty/nullish and provider_place_id exists
        if (!data || data.place_id || !data.provider_place_id) {
            return {
                saved: false,
                alreadyExists: false,
                message: "Invalid destination data",
                data: null,
            };
        }

        const name = data.name || data.destination || "";

        const stateCode = data.state_code ?? null;
        const countryCode = (data.country_code ?? data.countryCode)?.toLowerCase() ?? null;
        const provider = data.provider || "geoapify";
        const formatted = data.formatted || ""
        const slug = data.slug || ""
        const query = `
        INSERT INTO destinations (
            slug, provider, provider_place_id, name, formatted,
            city, state, state_code, country, country_code,
            lat, lon, result_type, timezone
        )
        VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8,
            $9, $10, $11, $12, $13, $14
        )
        ON CONFLICT (provider, provider_place_id)
        DO NOTHING
        RETURNING
            id, place_id, provider_place_id, slug, name, formatted,
            state, country, lat, lon;
    `;

        const values = [
            slug,
            provider,
            data.provider_place_id,
            name,
            formatted,
            data.city ?? null,
            data.state ?? null,
            stateCode,
            data.country ?? null,
            countryCode,
            data.lat ?? null,
            data.lon ?? null,
            data.resultype ?? null,
            data.timezone ?? null
        ];

        try {
            const { rows } = await pool.query(query, values);
            console.log("row", rows)
            if (!rows) {
                return {
                    saved: false,
                    alreadyExists: true,
                    message: "This place_id already exists",
                    data: null,
                };
            }

            return {
                saved: true,
                alreadyExists: false,
                message: "Destination saved successfully",
                data: rows,
            };
        } catch (error) {
            return {
                saved: false,
                alreadyExists: true,
                message: "A destination with this slug already exists",
                data: null,
            };
            throw error;
        }
    }

    async handleDataToSaveinTripsDB(payload, userId) {
        // 1. Guard / Input validation
        logger.info("inserting data into user trip")
        if (!userId) {
            const error = new Error("Please login before creating trip");
            error.statusCode = 401;
            throw error;
        }
        const sql = `
        INSERT INTO trips (
            user_id,
            place_id,
            title,
            destination,
            country,
            flag,
            cover_image,
            start_date,
            end_date,
            number_of_days,
            budget,
            currency,
            travelers_count,
            traveler_type,
            travel_style
        )
        VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
        )
        ON CONFLICT (user_id, place_id, title) DO NOTHING
        RETURNING *;
    `;

        const values = [
            userId,
            payload.place_id,
            payload.title,
            payload.destination,
            payload.country,
            payload.flag ?? null,
            payload.coverImage ?? null,
            payload.startDate,
            payload.endDate,
            payload.numberOfDays,
            payload.budget,
            payload.currency || "INR",
            payload.travelersCount,
            payload.travelerType,
            payload.travelStyle
        ];

        try {
            const { rows } = await pool.query(sql, values);

            // Triggered when ON CONFLICT (user_id, place_id) DO NOTHING skips the insert
            if (rows.length === 0) {
                const error = new Error("A trip for this destination already exists");
                error.statusCode = 409;
                return { error }
            }

            return rows[0];
        } catch (error) {
            logger.error("Something Bad Happened in DB :", error.message);
            message = error.message;
        }
    }


    async gettingUserTrips(userId) {

        const sql = `
        SELECT
            id,
            trip_id,
            user_id,
            place_id,
            title,
            destination,
            country,
            flag,
            cover_image,
            start_date,
            end_date,
            number_of_days,
            budget,
            currency,
            travelers_count,
            traveler_type,
            travel_style
        FROM trips
        WHERE user_id = $1
        ORDER BY created_at DESC;
    `;

        try {
            const { rows } = await pool.query(sql, [userId]);
            return rows;
        } catch (error) {
            const serverErr = new Error("Failed to fetch trips from database");
            serverErr.statusCode = 500;
            throw serverErr;
        }
    }
}
module.exports = manageTripsPerUser