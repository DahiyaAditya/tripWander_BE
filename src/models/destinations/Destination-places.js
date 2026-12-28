const pool = require("../../db");
const logger = require("../../lib/logger");

class handleFunctionForPlacesData {
    static ALL_TRAVEL_CATEGORIES = [
        "tourism",
        "catering",
        "entertainment",
        "leisure",
        "natural",
        "beach",
        "heritage",
        "accommodation",
        "commercial.marketplace",
        "commercial.shopping_mall"
    ].join(",");
    static CATEGORY_GROUPS = {
        sightseeing: "tourism.attraction,tourism.sights,heritage,entertainment.museum",
        beaches_nature: "beach,natural,leisure.park,national_park",
        dining: "catering.restaurant,catering.cafe,catering.bar,catering.pub",
        nightlife: "adult.nightclub,adult.casino,catering.bar,catering.pub",
        stays: "accommodation.hotel,accommodation.hostel,accommodation.guest_house",
        shopping: "commercial.marketplace,commercial.shopping_mall,commercial.gift_and_souvenir",
        entertainment: "entertainment,leisure"
    };
}
class manageDestinationPlacesByPlaceID {
    constructor() {
        this._instance = null
    }

    static getInstance() {
        if (!this._instance) {
            this._instance = new manageDestinationPlacesByPlaceID();
        }

        return this._instance;
    }


    async getProviderPlaceID(placeId) {
        const { rows } = await pool.query(
            `SELECT provider_place_id FROM destinations WHERE place_id = $1 LIMIT 1;`,
            [placeId]
        );
        console.log("rows", rows)
        return rows[0]?.provider_place_id;
    }
    async fetchAllDestinationFromDbByPlaceID(destination_place_id, lastId = null, limit = 20) {

        if (!destination_place_id) {
            return { places: [], nextCursor: null, hasMore: false };
        }

        const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
        // Fetch 1 extra row to know if there are more items to scroll
        const fetchLimit = safeLimit + 1;

        const query = `
        SELECT
            id,
            place_id,
            destination_place_id,
            provider,
            provider_place_id,
            name,
            details,
            created_at,
            updated_at
        FROM destination_places
        WHERE destination_place_id = $1
        ORDER BY id ASC
        LIMIT $2;
    `;

        try {
            const { rows } = await pool.query(query, [destination_place_id, fetchLimit]);

            const hasMore = rows.length > safeLimit;
            const places = hasMore ? rows.slice(0, safeLimit) : rows;
            const nextCursor = places.length > 0 ? places[places.length - 1].id : null;

            return {
                places,
                nextCursor,
                hasMore
            };
        } catch (error) {
            logger.error(`Error fetching places from DB for destination_place_id ${destination_place_id}: ${error.message}`);
            throw error;
        }
    }

    async handleSavingPlacesDataByPlaceID(destinationPlaceId, features = [], result = []) {
        logger.info("now inserting data inside DB")
        if (!destinationPlaceId || !Array.isArray(features) || features.length === 0) {
            return [];
        }


        const incomingIds = features
            .map((f) => f?.properties?.place_id)
            .filter(Boolean);
        const { rows: existingRows } = await pool.query(
            `SELECT provider_place_id
         FROM destination_places
         WHERE provider = 'geoapify'
           AND destination_place_id = $1
           AND provider_place_id = ANY($2::text[])`,
            [destinationPlaceId, incomingIds]
        );

        const existingIdSet = new Set(existingRows.map((r) => r.provider_place_id));

        // 3. Keep ONLY the ones NOT already in DB (e.g. the 30 new ones out of 50)
        const newFeatures = features.filter(
            (f) => !existingIdSet.has(f.properties.place_id)
        );

        if (newFeatures.length === 0) {
            logger.info(`All ${features.length} places already exist in DB — skipping inserts`);
            return result;
        }

        // 4. Insert ONLY the new unique rows (ON CONFLICT DO NOTHING protects against race conditions)
        const insertQuery = `
        INSERT INTO destination_places (
            destination_place_id,
            provider,
            provider_place_id,
            name,
            details,
            created_at,
            updated_at
        )
        VALUES ($1, 'geoapify', $2, $3, $4::jsonb, NOW(), NOW())
        ON CONFLICT (provider, provider_place_id) DO NOTHING
        RETURNING *;
    `;

        const newlySaved = [];

        for (const feature of newFeatures) {
            const props = feature.properties;

            const details = {
                categories: props.categories || [],
                category: props.categories?.[props.categories.length - 1] || null,
                formatted: props.formatted || null,
                address_line1: props.address_line1 || null,
                address_line2: props.address_line2 || null,
                city: props.city || null,
                suburb: props.suburb || null,
                state: props.state || null,
                postcode: props.postcode || null,
                lat: props.lat ?? null,
                lon: props.lon ?? null,
                website: props.website || null,
                opening_hours: props.opening_hours || null,
                description: props.description || null,
                contact: props.contact || null,
                facilities: props.facilities || null,
                image_url: props.wiki_and_media?.image || null,
                wikidata: props.wiki_and_media?.wikidata || null
            };

            try {
                const { rows } = await pool.query(insertQuery, [
                    destinationPlaceId,
                    props.place_id,
                    props.name,
                    JSON.stringify(details)
                ]);

                if (rows.length > 0) {
                    newlySaved.push(rows[0]);
                }
            } catch (error) {
                logger.error(`Failed to save place "${props.name}": ${error.message}`);
            }
        }

        logger.info(`Inserted ${newlySaved.length} new places (skipped ${existingIdSet.size} already in DB)`);
        return newlySaved;
    }


}


module.exports = {
    manageDestinationPlacesByPlaceID,
    handleFunctionForPlacesData
};