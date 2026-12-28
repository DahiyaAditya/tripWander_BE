const express = require('express');
const pool = require('../../db');
const logger = require('../../lib/logger')
const router = express.Router();
const { getAllDestination } = require("../../services/destinations");

router.get('', async (req, res) => {
    logger.info("destination request received")
    try {
        const destination =
            typeof req.query.destination === "string"
                ? req.query.destination.trim()
                : "";

        if (!destination) {
            return res.status(400).json({
                success: false,
                message: "destination query parameter is required"
            });
        }
        const destinationresult = await getAllDestination(destination)
        return res.status(200).json({
            success: true,
            destinations: destinationresult
        });
    } catch (error) {

    }
})


module.exports = router