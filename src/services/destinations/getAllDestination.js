const logger = require("../../lib/logger");
const { manageDestination, handlefunctionforDestination } = require('../../models/destinations/destination')
const getalldestination = async (destination) => {
    logger.info(`Fetching data for ${destination}`);
    let status = 500;
    let message = "Failed to fetch destinations";
    let result = [];

    try {
        // 1. CHECK DATABASE FIRST
        const destinationManager = manageDestination.getInstance();
        const dbResults = await destinationManager.searchDestinationsInDB(destination);
        if (dbResults.length > 0) {
            logger.info(`DB hit for "${destination}" — skipping Geoapify`);
            status = 200,
                message = "Destinations retrieved from database",
                result = dbResults

        }
        if (result.length < 2) {
            logger.info(`DB miss for "${destination}" — fetching from Geoapify`);

            const apiKey = process.env.GEOAPIFY_API_KEY;
            if (!apiKey) {
                throw new Error("GEOAPIFY_API_KEY is not configured");
            }

            const url = new URL(
                "https://api.geoapify.com/v1/geocode/autocomplete"
            );

            url.search = new URLSearchParams({
                text: destination,
                type: 'city',
                limit: "3",
                format: "json",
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
            const destinationFormatter = new handlefunctionforDestination();
            const cleanResults = destinationFormatter.formatGeoapifyResults(data.results);
            result = [...cleanResults, ...result];
            message = "Destinations retrieved from database and external Api"
            status = 200
        }


    } catch (error) {
        logger.error("Geoapify request failed", error.message);
        message = error.message;
    }

    return { status, message, result };
};

module.exports = getalldestination;