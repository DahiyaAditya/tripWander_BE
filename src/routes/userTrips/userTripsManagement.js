const express = require('express');
const logger = require('../../lib/logger');
const { validatePayload } = require('../../lib/payload-validator');
const { handleDataForTripsPerUser, handleGetUserTrips } = require('../../services/userTrips');

const router = express.Router();

// Create a trip for the logged-in user
router.post('/', async (req, res) => {
    logger.info(`creating trips for ${req.body}`)
    try {
        const myReqBody = req.body
        const validateMyPayload = validatePayload(myReqBody, "CreateTripRequest")
        if (!validateMyPayload.isValid) {
            return res.status(400).json({
                success: false,
                errors: validateMyPayload.errors
            });
        }

        const myTripResult = await handleDataForTripsPerUser(myReqBody, req.user.userId)
        console.log("mytripResult", myTripResult)
        return res.status(myTripResult.status).json({
            success: myTripResult.status < 400,
            message: myTripResult.message,
            trip: myTripResult.result
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: `Could not create trip ${error}`
        });
    }
});

// Get trips belonging to the logged-in user
router.get('/savetrips', async (req, res) => {
    logger.info("fetching all trips for users")
    try {
        const user = req.user.userId
        if (!user) {
            return res.status(500).json({
                success: false,
                message: 'pls login or invalid user ID'
            });
        }
        const handleGetUserTrip = await handleGetUserTrips(user)
        console.log(">>", handleGetUserTrip)
        return res.json({
            status: handleGetUserTrip.status,
            message: handleGetUserTrip.message,
            trips: handleGetUserTrip.result
        });
    } catch (error) {
        console.error('Get trips error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Could not fetch trips'
        });
    }
});

module.exports = router;