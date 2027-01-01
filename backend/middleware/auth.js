import crypto from "crypto";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { findUserById, sanitizeUser } from "../utils/userStore.js";

dotenv.config();

const configuredSecret = process.env.JWT_SECRET?.trim();
const JWT_SECRET = configuredSecret || crypto.randomBytes(32).toString("hex");
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN?.trim() || "7d";

if (!configuredSecret) {
    console.warn(
        "[auth] JWT_SECRET is not set in backend/.env. Using a temporary secret for this session (tokens reset on restart)."
    );
}

export function signToken(user) {
    return jwt.sign(
        {
            sub: user.id,
            email: user.email,
            name: user.name,
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
    );
}

export function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization || "";
    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({
            error: "Authentication required. Please sign in to continue.",
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = findUserById(decoded.sub);

        if (!user) {
            return res.status(401).json({
                error: "Account no longer exists. Please sign in again.",
            });
        }

        req.user = sanitizeUser(user);
        return next();
    } catch (err) {
        const message =
            err?.name === "TokenExpiredError"
                ? "Your session has expired. Please sign in again."
                : "Invalid authentication token. Please sign in again.";
        return res.status(401).json({ error: message });
    }
}
