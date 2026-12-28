const logger = require("../../lib/logger");
const manageTripsPerUser = require("../../models/trips/save-user-tips");

const handleDataForTripsPerUser = async (myTripData, user) => {
    logger.info(`Fetching data  ${myTripData}, for ${user}`);
    let status = 500;
    let message = "Failed to fetch trip";
    let result = null;

    try {
        // 1. CHECK DATABASE FIRST
        const userPerTripInstance = manageTripsPerUser.getInstance();

        // 1. If destination isn't in DB yet, save it first to get its UUID place_id
        let resolvedPlaceId = myTripData.place_id;

        if (!resolvedPlaceId || resolvedPlaceId === "") {
            const savedDest = await userPerTripInstance.handleSavingDestinationIntoDB(myTripData);
            console.log("saved", savedDest.data[0])
            if (savedDest?.data[0].place_id) {
                myTripData.place_id = savedDest.data[0].place_id;
            }
            if (!myTripData.place_id || myTripData.place_id == "") {
                return {
                    status: 400,
                    message: "Place_id is not received from DB",
                    result: null
                };
            }
        }
        if (myTripData.place_id) {
            // 2. Now save the trip with the valid UUID place_id

            const mySavedResult = await userPerTripInstance.handleDataToSaveinTripsDB(myTripData, user);
            status = 200;
            message = "Trip created successfully";
            result = mySavedResult;
        }

    } catch (error) {
        console.log("inside catch")
        status = error.statusCode || 500;
        message = error.message || "Failed to save trip";
        logger.error(`handleDataForTripsPerUser failed: ${message}`);
    }

    return { status, message, result };
};

module.exports = handleDataForTripsPerUser;