const express = require('express');
const pool = require('../../db');
const logger = require('../../lib/logger')
const router = express.Router();
const { getAllPlacesData } = require("../../services/destinations");

router.get('', async (req, res) => {
    logger.info("places with place request received")

    try {
        const placeData =
            typeof req.query.placeId === "string"
                ? req.query.placeId.trim()
                : "";

        if (!placeData) {
            return res.status(400).json({
                success: false,
                message: "Invalid PlaceId, something went wrong."
            });
        }
        const destinationresult = await getAllPlacesData(placeData, req.query.limit)
        console.log("???", destinationresult)
        return res.status(200).json({
            success: true,
            destinations: destinationresult
        });
    } catch (error) {

    }
})


module.exports = router