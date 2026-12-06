import { beforeEach, expect, test, vi } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { pool } from "../src/db/pool.js";
import { resetData } from "./postgresSetup.js";

beforeEach(resetData);
const register = (id: number, email: string) => request(app).post(`/events/${id}/registrations`).send({ name: " Test ", email });

test("last seat permits exactly one concurrent registration", async () => {
    const responses = await Promise.all([register(3, "a@test.io"), register(3, "b@test.io")]);
    expect(responses.map(r => r.status).sort()).toEqual([201, 400]);
    const event = await request(app).get("/events/3");
    expect(event.body).toMatchObject({ registeredCount: 1, status: "SoldOut" });
});

test("capacity reduction and creation serialize on the event", async () => {
    await register(1, "a@test.io");
    const [registration, capacity] = await Promise.all([
        register(1, "b@test.io"), request(app).patch("/events/1").send({ capacity: 1 }),
    ]);
    expect([201, 400]).toContain(registration.status);
    expect([200, 409]).toContain(capacity.status);
    const event = await request(app).get("/events/1");
    expect(event.body.registeredCount).toBeLessThanOrEqual(event.body.capacity);
});

test("concurrent delete and creation keep count and status consistent", async () => {
    const first = await register(3, "a@test.io");
    const [deleted, created] = await Promise.all([
        request(app).delete(`/events/3/registrations/${first.body.id}`), register(3, "b@test.io"),
    ]);
    expect(deleted.status).toBe(204);
    expect([201, 400]).toContain(created.status);
    const event = await request(app).get("/events/3");
    expect(event.body.registeredCount).toBe(created.status === 201 ? 1 : 0);
    expect(event.body.status).toBe(created.status === 201 ? "SoldOut" : "Open");
});

test("concurrent normalized duplicate email is rejected", async () => {
    const responses = await Promise.all([register(1, " A@TEST.IO "), register(1, "a@test.io")]);
    expect(responses.map(r => r.status).sort()).toEqual([201, 409]);
});

test.each(["Draft", "SoldOut", "Cancelled", "Completed"])("%s cannot register", async status => {
    const event = await request(app).post("/events").send({ title: status, capacity: 2, status, startsAt: "2027-01-01T00:00:00Z" });
    expect((await register(event.body.id, "a@test.io")).status).toBe(400);
    expect((await request(app).get(`/events/${event.body.id}/availability`)).body.canRegister).toBe(false);
});

test("manual SoldOut to Open is forbidden, automatic deletion reopens", async () => {
    const registration = await register(3, "a@test.io");
    expect((await request(app).patch("/events/3").send({ status: "Open" })).status).toBe(400);
    expect((await request(app).delete(`/events/db/3/registrations/${registration.body.id}`)).status).toBe(204);
    expect((await request(app).get("/events/3")).body.status).toBe("Open");
});

test("capacity changes keep Open and SoldOut in sync on both routes", async () => {
    const registration = await register(3, "a@test.io");
    expect(registration.status).toBe(201);
    expect((await request(app).patch("/events/3").send({ capacity: 2 })).body.status).toBe("Open");
    expect((await request(app).patch("/events/db/3").send({ capacity: 1 })).status).toBe(200);
    expect((await request(app).get("/events/3")).body.status).toBe("SoldOut");
    expect((await request(app).patch("/events/db/3").send({ capacity: 2 })).status).toBe(200);
    expect((await request(app).get("/events/3")).body.status).toBe("Open");
});

test("db deletion checks missing event, registration, and ownership", async () => {
    const registration = await register(1, "a@test.io");
    expect((await request(app).delete(`/events/db/999/registrations/${registration.body.id}`)).status).toBe(404);
    expect((await request(app).delete("/events/db/1/registrations/999999")).status).toBe(404);
    expect((await request(app).delete(`/events/db/2/registrations/${registration.body.id}`)).status).toBe(404);
    expect((await request(app).get("/events/1")).body.registeredCount).toBe(1);
});

test("multi-field patch is atomic and returns ISO dates and computed count", async () => {
    await register(1, "a@test.io");
    await register(1, "b@test.io");
    expect((await request(app).patch("/events/1").send({ title: "Must not persist", capacity: 1 })).status).toBe(409);
    const response = await request(app).patch("/events/1").send({ title: "Updated", capacity: 2, startsAt: "2027-01-01T00:00:00Z" });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ title: "Updated", capacity: 2, registeredCount: 2, startsAt: "2027-01-01T00:00:00.000Z" });
});

test("query and connection failures reach centralized error handler", async () => {
    const query = vi.spyOn(pool, "query").mockRejectedValueOnce(new Error("query failed"));
    expect((await request(app).get("/events")).status).toBe(500);
    query.mockRestore();
    const connect = vi.spyOn(pool, "connect").mockRejectedValueOnce(new Error("connection failed"));
    expect((await request(app).delete("/events/1/registrations/1")).status).toBe(500);
    connect.mockRestore();
});
