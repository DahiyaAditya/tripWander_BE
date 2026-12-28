const logger = require("../../lib/logger");
const manageTripsPerUser = require("../../models/trips/save-user-tips");

const handleDataForTripsPerUser = async (user) => {
    logger.info(`Fetching data  for ${user}`);
    let status = 500;
    let message = "Failed to fetch trip";
    let result = null;

    try {
        // 1. CHECK DATABASE FIRST
        const userPerTripInstance = manageTripsPerUser.getInstance();

        const mySavedResult = await userPerTripInstance.gettingUserTrips(user);
        console.log("mySavedRes", mySavedResult)
        if (mySavedResult) {
            status = 200
            message = "All Trips are fetched"
            result = mySavedResult
        };

    } catch (error) {
        status = error.statusCode || 500;
        message = error.message || "Failed to save trip";
    }

    return { status, message, result };
};

module.exports = handleDataForTripsPerUser;