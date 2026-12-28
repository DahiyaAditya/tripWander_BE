
const pool = require('../../db');
const { OAuth2Client } = require('google-auth-library');


const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

class googleAutentication {
    constructor() {
        this._instance = null
    }
    static getInstance() {
        if (!this._instance) {
            this._instance = new googleAutentication()
        }
        return this._instance
    }
    async findOrCreateGoogleUser(payload) {
        return pool.query(`
                INSERT INTO users (google_id, name, email, picture)
                VALUES ($1, $2, $3, $4)
                ON CONFLICT (google_id)
                DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email, picture = EXCLUDED.picture
                RETURNING id, google_id, name, email, picture
            `, [payload.sub, payload.name, payload.email, payload.picture]
        );
    }
}
class verfyAutenticationToken {
    constructor() {
        this._instance = null
    }
    static getInstance() {
        if (!this._instance) {
            this._instance = new verfyAutenticationToken()
        }
        return this._instance
    }
    async verifyGoogleToken(credential) {

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        if (!payload || !payload.sub || !payload.email || payload.email_verified !== true) {
            throw new Error('Google account is not verified');
        }

        return payload;
    }
}
module.exports = { googleAutentication, verfyAutenticationToken }