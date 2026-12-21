import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { User, anyone, clear, connect, disconnect, person } from "./helpers.js";

const { makeCreateAgent } = await import("../controllers/userController.js");
const { seedDemo } = await import("../utils/demo.js");

before(connect);
beforeEach(clear);
after(disconnect);

const newUser = { name: "Asha", email: "asha@example.com", password: "password123" };

// Runs the invite controller with a fake mailer and returns what it answered.
async function invite(send, body, user = {}) {
    const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { this.body = JSON.parse(JSON.stringify(b)); return this; } };
    await makeCreateAgent(send)({ body, user }, res);
    return res;
}

test("no answer ever contains a password hash or a token", async () => {
    const registered = await anyone().post("/api/auth/register").send(newUser);
    const loggedIn = await anyone().post("/api/auth/login").send(newUser);
    assert.equal(registered.status, 201);
    assert.equal(loggedIn.status, 200);
    for (const { body } of [registered, loggedIn]) {
        for (const field of ["password", "token", "inviteHash"]) assert.equal(field in body, false);
    }
});

test("the login cookie is hidden from scripts and lasts 30 days", async () => {
    await anyone().post("/api/auth/register").send(newUser);
    const [cookie] = (await anyone().post("/api/auth/login").send(newUser)).headers["set-cookie"];
    for (const part of ["Max-Age=2592000", "HttpOnly", "Secure", "SameSite=None", "Partitioned"]) assert.ok(cookie.includes(part), part);
});

test("nobody can sign up as an admin", async () => {
    const res = await anyone().post("/api/auth/register").send({ ...newUser, role: "admin" });
    assert.equal(res.body.role, "user");
});

test("a login that sends a database query instead of text is refused", async () => {
    await anyone().post("/api/auth/register").send(newUser);
    const res = await anyone().post("/api/auth/login").send({ email: { $gt: "" }, password: "password123" });
    assert.equal(res.status, 400);
});

test("changing a name does not break the password", async () => {
    await anyone().post("/api/auth/register").send(newUser);
    const user = await User.findOne({ email: newUser.email }).select("+password");
    user.name = "Asha K";
    await user.save();
    assert.equal((await anyone().post("/api/auth/login").send(newUser)).status, 200);
});

test("an invite carries a link, not a password, and the link works once", async () => {
    let mail;
    const res = await invite(async (m) => { mail = m; }, { name: "Ravi", email: "ravi@example.com", role: "agent" });
    assert.equal(res.code, 201);
    assert.equal("password" in mail, false);
    assert.equal("inviteHash" in res.body, false);
    const use = () => anyone().post("/api/auth/set-password").send({ token: mail.token, password: "my-own-one" });
    assert.equal((await use()).status, 200);
    assert.equal((await use()).status, 400);
    const login = await anyone().post("/api/auth/login").send({ email: "ravi@example.com", password: "my-own-one" });
    assert.equal(login.body.role, "agent");
});

test("an expired invite is refused, and a failed email leaves no account behind", async () => {
    let mail;
    await invite(async (m) => { mail = m; }, { name: "Ravi", email: "ravi@example.com", role: "agent" });
    await User.updateOne({ email: "ravi@example.com" }, { inviteExpires: new Date(0) });
    assert.equal((await anyone().post("/api/auth/set-password").send({ token: mail.token, password: "my-own-one" })).status, 400);
    const failed = await invite(async () => { throw new Error("mail is down"); }, { name: "Mira", email: "mira@example.com", role: "agent" });
    assert.equal(failed.code, 502);
    assert.equal(await User.exists({ email: "mira@example.com" }), null);
});

test("only a real admin can invite", async () => {
    const agent = await person("agent");
    assert.equal((await agent.post("/api/users/create-agent").send({ name: "X", email: "x@example.com", role: "admin" })).status, 403);
    const demo = await invite(async () => assert.fail("no email expected"), { name: "X", email: "x@example.com", role: "agent" }, { demo: true });
    assert.equal(demo.code, 403);
});

test("demo data can be added twice without copies", async () => {
    await seedDemo();
    await seedDemo();
    assert.equal(await User.countDocuments(), 3);
    const res = await anyone().post("/api/auth/login").send({ email: "admin@example.com", password: "password123" });
    assert.equal(res.body.role, "admin");
});
