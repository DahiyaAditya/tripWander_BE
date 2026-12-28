const logger = require("../../lib/logger");
const { managePlacesAutoComplete } = require("../../models/destinations/destinaton-autocomplete");


const getPlacesDataAutocomplete = async (address, destination_place_id) => {
    logger.info(`Fetching data for ${address} , ${destination_place_id}`);
    let status = 500;
    let message = "Failed to fetch destinations";
    let result = [];

    try {
        // 1. CHECK DATABASE FIRST
        const destinationManager = managePlacesAutoComplete.getInstance();
        const dbResults = await destinationManager.fetchingAutocompleteFromDB(address);
        if (dbResults.length > 0) {
            logger.info(`DB hit for "${address}" — skipping Geoapify`);
            status = 200,
                message = "Destinations retrieved from database",
                result = dbResults

        }
        if (result.length < 4) {
            logger.info(`DB miss for "${address}" — fetching from Geoapify`);

            const apiKey = process.env.GEOAPIFY_API_KEY;
            if (!apiKey) {
                throw new Error("GEOAPIFY_API_KEY is not configured");
            }

            const url = new URL("https://api.geoapify.com/v1/geocode/autocomplete");

            url.search = new URLSearchParams({
                text: address,
                limit: "5",
                format: "json",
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
            result = [...result, ...data.results]
        }


    } catch (error) {
        logger.error("Geoapify request failed", error.message);
        message = error.message;
    }

    return { status, message, result };
};

module.exports = getPlacesDataAutocomplete;