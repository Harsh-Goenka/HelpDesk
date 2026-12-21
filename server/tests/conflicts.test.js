import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { Ticket, clear, connect, disconnect, person } from "./helpers.js";

before(connect);
beforeEach(clear);
after(disconnect);

const body = { title: "Broken", description: "Help" };

test("when several agents take one ticket at the same moment, exactly one gets it", async () => {
    const owner = await person("user");
    const agents = await Promise.all([1, 2, 3, 4, 5].map(() => person("agent")));
    const ticket = (await owner.post("/api/tickets").send(body)).body;
    const results = await Promise.all(
        agents.map((a) => a.patch(`/api/tickets/${ticket._id}`).send({ assignedTo: a.id, version: ticket.version }))
    );
    const winners = results.filter((r) => r.status === 200);
    assert.equal(winners.length, 1);
    assert.equal((await Ticket.findById(ticket._id)).assignedTo.toString(), winners[0].body.assignedTo);
});

test("an edit based on an old version is refused", async () => {
    const [owner, admin] = [await person("user"), await person("admin")];
    const ticket = (await owner.post("/api/tickets").send(body)).body;
    const path = `/api/tickets/${ticket._id}`;
    await owner.post(`${path}/comments`).send({ text: "New information" });
    assert.equal((await admin.patch(path).send({ status: "closed", version: ticket.version })).status, 409);
    assert.equal((await admin.patch(path).send({ status: "closed" })).status, 400);
});

test("comments sent together are all kept", async () => {
    const owner = await person("user");
    const ticket = (await owner.post("/api/tickets").send(body)).body;
    await Promise.all([1, 2, 3, 4, 5].map((n) => owner.post(`/api/tickets/${ticket._id}/comments`).send({ text: `Comment ${n}` })));
    assert.equal((await Ticket.findById(ticket._id)).comments.length, 5);
});

test("sending the same request twice creates one ticket", async () => {
    const owner = await person("user");
    const send = () => owner.post("/api/tickets").set("Idempotency-Key", "abc").send(body);
    const first = await send();
    const again = await send();
    assert.equal(again.status, 201);
    assert.equal(again.body._id, first.body._id);
    await Promise.all([1, 2, 3].map(() => owner.post("/api/tickets").set("Idempotency-Key", "together").send(body)));
    assert.equal(await Ticket.countDocuments(), 2);
});

test("two people using the same key never see each other's answer", async () => {
    const [a, b] = [await person("user"), await person("user")];
    const first = await a.post("/api/tickets").set("Idempotency-Key", "same").send({ title: "Private", description: "Mine" });
    const second = await b.post("/api/tickets").set("Idempotency-Key", "same").send(body);
    assert.equal(second.status, 201);
    assert.notEqual(second.body._id, first.body._id);
    assert.equal(second.body.title, body.title);
});

test("a key cannot be reused for a different request, and a failed request can be retried", async () => {
    const owner = await person("user");
    const send = (data) => owner.post("/api/tickets").set("Idempotency-Key", "k").send(data);
    assert.equal((await send({ title: "" })).status, 400);
    assert.equal((await send(body)).status, 201);
    assert.equal((await send({ ...body, title: "Different" })).status, 422);
});
