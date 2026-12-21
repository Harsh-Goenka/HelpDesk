import crypto from "node:crypto";
import jwt from "jsonwebtoken";

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

// The website and the API live on different domains. `partitioned` lets browsers that
// block third-party cookies still keep this login cookie, for our website only.
export const cookieOptions = { httpOnly: true, secure: true, sameSite: "none", partitioned: true };

export function setSessionCookie(res, userId) {
    const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "30d" });
    return res.cookie("token", token, { ...cookieOptions, maxAge: THIRTY_DAYS });
}

export const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");

export const randomToken = () => crypto.randomBytes(32).toString("hex");
