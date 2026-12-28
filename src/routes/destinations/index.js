const express = require("express");
const router = express.Router();

router.use('/getalldestination', require("./getAllDestinations"));
router.use("/places/autocomplete", require('./getPlacesDataAutocomplete'))
router.use("/places", require("./getAllPlacesData"));

module.exports = router;