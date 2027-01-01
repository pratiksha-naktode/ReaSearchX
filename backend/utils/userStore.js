import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

function ensureStore() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(USERS_FILE)) {
        fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2), "utf8");
    }
}

function readUsers() {
    ensureStore();
    try {
        const raw = fs.readFileSync(USERS_FILE, "utf8");
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeUsers(users) {
    ensureStore();
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
}

export function sanitizeUser(user) {
    if (!user) return null;
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
    };
}

export function findUserByEmail(email) {
    const normalized = String(email || "").trim().toLowerCase();
    if (!normalized) return null;
    return readUsers().find((u) => u.email === normalized) || null;
}

export function findUserById(id) {
    if (!id) return null;
    return readUsers().find((u) => u.id === id) || null;
}

export function createUser({ name, email, passwordHash }) {
    const users = readUsers();
    const normalizedEmail = String(email).trim().toLowerCase();

    const newUser = {
        id: crypto.randomUUID(),
        name: String(name).trim(),
        email: normalizedEmail,
        passwordHash,
        createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    writeUsers(users);
    return sanitizeUser(newUser);
}
