const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const pool = require('./db');
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
const authRoutes = require('./routes/Auth');
const authenticateToken = require("./validators/authenticateToken")
const allUserTrips = require('./routes/userTrips')
const getAllDestination = require('./routes/destinations')
const getDestinationPlacesData = require('./routes/destinations')

//Authentication
console.log("i am here")
app.use('/api/auth', authRoutes);

//Api to do CRUD for per user trip
app.use('/api/trips', authenticateToken, allUserTrips)
//Api to get all the destination
app.use('/api/destination', authenticateToken, getAllDestination)

module.exports = app;