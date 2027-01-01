import express from "express";
import bcrypt from "bcryptjs";
import { createUser, findUserByEmail, sanitizeUser } from "../utils/userStore.js";
import { requireAuth, signToken } from "../middleware/auth.js";

const router = express.Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Register a new account
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body || {};
        const cleanName = typeof name === "string" ? name.trim() : "";
        const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const rawPassword = typeof password === "string" ? password : "";

        if (!cleanName || cleanName.length < 2) {
            return res.status(400).json({ error: "Name must be at least 2 characters." });
        }
        if (!EMAIL_REGEX.test(cleanEmail)) {
            return res.status(400).json({ error: "Please enter a valid email address." });
        }
        if (rawPassword.length < 6) {
            return res.status(400).json({ error: "Password must be at least 6 characters." });
        }

        if (findUserByEmail(cleanEmail)) {
            return res.status(409).json({ error: "An account with this email already exists." });
        }

        const passwordHash = await bcrypt.hash(rawPassword, 10);
        const user = createUser({
            name: cleanName,
            email: cleanEmail,
            passwordHash,
        });
        const token = signToken(user);

        return res.status(201).json({ token, user });
    } catch (error) {
        console.error("Register error:", error);
        return res.status(500).json({ error: "Unable to create account right now." });
    }
});

// Sign in to an existing account
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body || {};
        const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const rawPassword = typeof password === "string" ? password : "";

        if (!EMAIL_REGEX.test(cleanEmail) || !rawPassword) {
            return res.status(400).json({ error: "Email and password are required." });
        }

        const existing = findUserByEmail(cleanEmail);
        if (!existing) {
            return res.status(401).json({ error: "Invalid email or password." });
        }

        const matches = await bcrypt.compare(rawPassword, existing.passwordHash);
        if (!matches) {
            return res.status(401).json({ error: "Invalid email or password." });
        }

        const user = sanitizeUser(existing);
        const token = signToken(user);

        return res.json({ token, user });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({ error: "Unable to sign in right now." });
    }
});

// Verify current JWT and return active user profile
router.get("/me", requireAuth, (req, res) => {
    return res.json({ user: req.user });
});

export default router;
