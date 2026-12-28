const logger = require("../../lib/logger");
const { manageDestinationPlacesByPlaceID, handleFunctionForPlacesData } = require("../../models/destinations/Destination-places");

const getallplacesdata = async (PlacesData, limit, offset = 0, lastId = null) => {
    logger.info(`Fetching data for ${PlacesData}`);
    let status = 500;
    let message = "Failed to fetch destinations";
    let result = [];

    try {
        // 1. CHECK DATABASE FIRST
        const destinationPlacesManager = manageDestinationPlacesByPlaceID.getInstance();
        const { places, nextCursor, hasMore } = await destinationPlacesManager.fetchAllDestinationFromDbByPlaceID(PlacesData, limit);
        console.log("dbres", places)
        if (places.length > 0) {
            logger.info(`DB hit for "${PlacesData}" — skipping Geoapify`);
            status = 200,
                message = "Places are retrieved from database",
                result = [...places]
            console.log("result ", result.length, limit)

        }
        if (result.length < limit) {
            logger.info(`DB miss for "${PlacesData}" — fetching from Geoapify`);

            const apiKey = process.env.GEOAPIFY_API_KEY;
            if (!apiKey) {
                throw new Error("GEOAPIFY_API_KEY is not configured");
            }
            const destinationPlacesManager = manageDestinationPlacesByPlaceID.getInstance();
            const getProviderPlaceID = await destinationPlacesManager.getProviderPlaceID(PlacesData)
            const url = new URL("https://api.geoapify.com/v2/places");

            url.search = new URLSearchParams({
                categories: handleFunctionForPlacesData.CATEGORY_GROUPS.sightseeing,
                filter: `place:${getProviderPlaceID}`, // Goa's provider_place_id from `destinations` table
                conditions: "named",                // Skip unnamed OSM polygons
                limit: String(limit),
                offset: String(offset),             // Needed when user scrolls past cached rows
                lang: "en",
                apiKey
            }).toString();


            const response = await fetch(url.href);
            status = response.status;

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || `Geoapify request failed: ${response.status}`
                );
            }
            console.log("feature>>", data.features)
            if (Array.isArray(data.features) && data.features.length > 0) {
                // 1. Checks DB, drops the 20 that already exist, inserts ONLY the new unique rows,
                //    and returns ONLY those newly inserted rows (with their internal UUID `place_id` and `id`).
                console.log("balle balle")
                const newlySaved = await destinationPlacesManager.handleSavingPlacesDataByPlaceID(
                    PlacesData,
                    data.features,
                    result
                );
                console.log("i am here inside", newlySaved)
                result = {
                    places: newlySaved, // <--- ONLY the new rows to append after User B's 20
                    nextCursor: newlySaved.length > 0
                        ? newlySaved[newlySaved.length - 1].id
                        : lastId,
                };

                message = newlySaved.length > 0
                    ? `${newlySaved.length} new places retrieved and saved`
                    : "No new places found for this location";
            } else {
                result = { places: [], nextCursor: lastId, hasMore: false };
                message = "No more places found for this location";
            }
        }


    } catch (error) {
        logger.error("Geoapify request failed", error.message);
        message = error.message;
    }

    return { status, message, result };
};

module.exports = getallplacesdata;