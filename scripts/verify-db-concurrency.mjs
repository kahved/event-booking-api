/**
 * Real PostgreSQL concurrency verification, via the running HTTP API.
 * Requirements: Node 18+, configured PostgreSQL and `npm run dev`.
 * Run: node scripts/verify-db-concurrency.mjs
 * This creates isolated test Events and keeps them in the development DB.
 */
import assert from "node:assert/strict";

const base = process.env.API_BASE_URL ?? "http://localhost:3000";

async function api(method, path, payload) {
    const response = await fetch(`${base}${path}`, {
        method,
        headers: payload === undefined ? {} : { "Content-Type": "application/json" },
        body: payload === undefined ? undefined : JSON.stringify(payload),
    });
    const text = await response.text();
    let body;
    try { body = text ? JSON.parse(text) : null; }
    catch { body = text; }
    return { status: response.status, body };
}

async function makeOpenEvent(capacity) {
    const created = await api("POST", "/events/db", {
        title: `Concurrency test ${Date.now()} ${capacity}`,
        capacity,
        status: "Draft",
        startsAt: "2027-01-15T17:00:00Z",
    });
    assert.equal(created.status, 201, JSON.stringify(created));
    const id = created.body.id;
    const opened = await api("PATCH", `/events/db/${id}`, { status: "Open" });
    assert.equal(opened.status, 200, JSON.stringify(opened));
    return id;
}

function registration(name) {
    return { name, email: `${name.toLowerCase().replace(/[^a-z0-9]/g, "")}@example.com` };
}

// Test 1: two registrations compete for the final spot.
const id1 = await makeOpenEvent(1);
const [r1, r2] = await Promise.all([
    api("POST", `/events/db/${id1}/registrations`, registration("Alice")),
    api("POST", `/events/db/${id1}/registrations`, registration("Bob")),
]);
assert.deepEqual([r1.status, r2.status].sort(), [201, 409]);
const event1 = await api("GET", `/events/db/${id1}`);
assert.equal(event1.body.registeredCount, 1);
assert.equal(event1.body.capacity, 1);
assert.equal(event1.body.status, "SoldOut");
console.log("PASS: same final seat -> one 201, one 409");

// Test 2: capacity decrease competes with a registration.
const id2 = await makeOpenEvent(2);
const first = await api("POST", `/events/db/${id2}/registrations`, registration("Charlie"));
assert.equal(first.status, 201, JSON.stringify(first));
const [patch, second] = await Promise.all([
    api("PATCH", `/events/db/${id2}`, { capacity: 1 }),
    api("POST", `/events/db/${id2}/registrations`, registration("Dana")),
]);
// Either operation can win; the other must receive 409.
assert.deepEqual([patch.status, second.status].sort(), [200, 409,].sort());
const event2 = await api("GET", `/events/db/${id2}`);
assert.ok(event2.body.registeredCount <= event2.body.capacity, JSON.stringify(event2.body));
if (patch.status === 200) {
    assert.equal(event2.body.capacity, 1);
    assert.equal(event2.body.registeredCount, 1);
} else {
    assert.equal(event2.body.capacity, 2);
    assert.equal(event2.body.registeredCount, 2);
}
console.log("PASS: capacity change vs registration -> invariant preserved");
console.log("All concurrency checks passed. Test events remain in event_booking_dev.");
