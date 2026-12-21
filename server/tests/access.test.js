import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { Ticket, anyone, clear, connect, disconnect, person } from "./helpers.js";

before(connect);
beforeEach(clear);
after(disconnect);

const open = async (owner) =>
    (await owner.post("/api/tickets").send({ title: "Broken", description: "Help" })).body;

test("a stranger cannot read, change or comment on someone else's ticket", async () => {
    const [owner, stranger] = [await person("user"), await person("user")];
    const ticket = await open(owner);
    const path = `/api/tickets/${ticket._id}`;
    assert.equal((await stranger.get(path)).status, 404);
    assert.equal((await stranger.patch(path).send({ status: "closed", version: ticket.version })).status, 404);
    assert.equal((await stranger.post(`${path}/comments`).send({ text: "hi" })).status, 404);
    const saved = await Ticket.findById(ticket._id);
    assert.equal(saved.status, "new");
    assert.equal(saved.comments.length, 0);
});

test("the owner can comment but cannot change the status", async () => {
    const owner = await person("user");
    const ticket = await open(owner);
    const path = `/api/tickets/${ticket._id}`;
    assert.equal((await owner.post(`${path}/comments`).send({ text: "More detail" })).status, 201);
    const { version, comments } = (await owner.get(path)).body;
    assert.deepEqual(Object.keys(comments[0].user).sort(), ["_id", "name", "role"]);
    assert.equal((await owner.patch(path).send({ status: "closed", version })).status, 403);
});

test("an agent can take a free ticket, but not one that belongs to another agent", async () => {
    const [owner, first, second] = [await person("user"), await person("agent"), await person("agent")];
    const ticket = await open(owner);
    const path = `/api/tickets/${ticket._id}`;
    const taken = await first.patch(path).send({ assignedTo: first.id, status: "assigned", version: ticket.version });
    assert.equal(taken.status, 200);
    assert.equal(taken.body.assignedTo, first.id);
    assert.equal((await second.get(path)).status, 404);
    assert.equal((await second.patch(path).send({ assignedTo: second.id, version: taken.body.version })).status, 404);
});

test("an admin can close and reopen a ticket that an agent already has", async () => {
    const [owner, agent, admin] = [await person("user"), await person("agent"), await person("admin")];
    let ticket = await open(owner);
    const path = `/api/tickets/${ticket._id}`;
    await admin.patch(path).send({ assignedTo: agent.id, status: "assigned", version: ticket.version });
    await agent.post(`${path}/comments`).send({ text: "Fixed" });
    ticket = (await admin.get(path)).body;
    const closed = await admin.patch(path).send({ status: "closed", version: ticket.version });
    assert.equal(closed.status, 200);
    assert.equal(closed.body.assignedTo, agent.id);
    assert.equal((await agent.patch(path).send({ status: "assigned", version: closed.body.version })).status, 403);
    assert.equal((await admin.patch(path).send({ status: "assigned", version: closed.body.version })).status, 200);
});

test("a ticket cannot be given to a normal user, or closed without a comment", async () => {
    const [owner, admin] = [await person("user"), await person("admin")];
    const ticket = await open(owner);
    const path = `/api/tickets/${ticket._id}`;
    assert.equal((await admin.patch(path).send({ assignedTo: owner.id, version: ticket.version })).status, 400);
    assert.equal((await admin.patch(path).send({ status: "closed", version: ticket.version })).status, 400);
});

test("people who are not logged in, and broken ids, get a clean answer", async () => {
    assert.equal((await anyone().get("/api/tickets")).status, 401);
    const user = await person("user");
    assert.equal((await user.get("/api/tickets/not-an-id")).status, 404);
    assert.equal((await user.get("/api/users/agents")).status, 403);
});

test("the list shows each role only what it may see, a page at a time", async () => {
    const [owner, other, agent, busy, admin] = [
        await person("user"), await person("user"), await person("agent"), await person("agent"), await person("admin"),
    ];
    for (let i = 0; i < 12; i++) await open(owner);
    const taken = await open(other);
    await busy.patch(`/api/tickets/${taken._id}`).send({ assignedTo: busy.id, version: taken.version });

    const count = async (who) => (await who.get("/api/tickets?limit=100")).body.items.length;
    assert.deepEqual(await Promise.all([owner, other, agent, busy, admin].map(count)), [12, 1, 12, 13, 13]);

    const first = (await owner.get("/api/tickets")).body;
    const second = (await owner.get(`/api/tickets?offset=${first.next_offset}`)).body;
    assert.deepEqual([first.items.length, second.items.length], [10, 2]);
    assert.equal(new Set([...first.items, ...second.items].map((t) => t._id)).size, 12);
});
