const jwt = require('jsonwebtoken')
const { googleAutentication, verfyAutenticationToken } = require("../../models/Auth/authGoogle")
async function loginWithGoogle(credential) {
    const payload = await verfyAutenticationToken.getInstance().verifyGoogleToken(credential);
    const userResult = await googleAutentication.getInstance().findOrCreateGoogleUser(payload);
    const user = userResult.rows[0]
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    return { success: true, token, user };
}


module.exports =
    loginWithGoogle
