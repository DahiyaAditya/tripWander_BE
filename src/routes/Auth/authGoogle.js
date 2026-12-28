const express = require('express');
const { OAuth2Client } = require('google-auth-library');
const authService = require('../../services/Auth/index')


const router = express.Router();

const googleClient = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID
);

router.post('/google', async (req, res) => {
    try {
        const { credential } = req.body;
        console.log(">>", credential)
        const result = await authService.loginWithGoogle(credential);
        return res.status(200).json(result);
    } catch (error) {
        return res.status(401).json({ success: false, message: error.message });
    }
});


module.exports = router;