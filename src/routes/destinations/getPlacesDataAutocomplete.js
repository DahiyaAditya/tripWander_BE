const express = require('express');
const pool = require('../../db');
const logger = require('../../lib/logger')
const router = express.Router();
const { getPlacesDataAutocomplete } = require("../../services/destinations");
const { validatePayload } = require('../../lib/payload-validator');

router.post('', async (req, res) => {
    logger.info(`Places request address: ${req.body?.address}`);
    const { address, destination_place_id, limit } = req.body;

    try {

        const validationResult = validatePayload(
            req.body,
            "PlaceAutocompleteRequest"
        );

        if (!validationResult.isValid) {
            return res.status(400).json({
                success: false,
                errors: validationResult.errors
            });
        }
        const destinationResult = await getPlacesDataAutocomplete(address, destination_place_id);
        return res.status(200).json({
            success: true,
            destinations: destinationResult.result
        });
    } catch (error) {
        logger.error("Places route failed", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve places"
        });
    }
})


module.exports = router