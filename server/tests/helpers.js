import mongoose from "mongoose";
import request from "supertest";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret";
process.env.SALT = "4";
process.env.CLIENT_URL = "https://example.test/HelpDesk";

const url = process.env.TEST_MONGO_URL || "mongodb://127.0.0.1:27017/helpdesk_test";
// These tests delete everything between runs, so refuse any database not named for testing.
if (!new URL(url).pathname.endsWith("_test")) {
    throw new Error("TEST_MONGO_URL must point to a database whose name ends in _test.");
}

export const { default: app } = await import("../api.js");
export const { default: User } = await import("../models/userModel.js");
export const { default: Ticket } = await import("../models/ticketModel.js");
export const { default: IdempotencyKey } = await import("../models/idempotencyModel.js");

export async function connect() {
    await mongoose.connect(url);
    await Promise.all([User.init(), Ticket.init(), IdempotencyKey.init()]);
}

export const disconnect = () => mongoose.disconnect();

export const clear = () => Promise.all([User, Ticket, IdempotencyKey].map((m) => m.deleteMany({})));

const cookieFrom = (res) => res.headers["set-cookie"][0].split(";")[0];

// Creates a person with the given role and returns a client that is logged in as them.
export async function person(role, email = `${role}-${Math.random()}@example.com`) {
    const user = await User.create({ name: role, email, password: "password123", role });
    const cookie = cookieFrom(await request(app).post("/api/auth/login").send({ email, password: "password123" }));
    const call = (method) => (path) => request(app)[method](path).set("Cookie", cookie);
    return { id: user._id.toString(), user, get: call("get"), post: call("post"), patch: call("patch") };
}

export const anyone = () => request(app);
