import { test, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { resetData } from "./postgresSetup.js";
beforeEach(async () => {
    await resetData();
});

test("200 ve canRegister = true dönmelidir.", async () => {
    const response = await request(app).get("/events/1/availability");
    expect(response.status).toBe(200);
    expect(response.body.canRegister).toBe(true);
});

test("Kayıt oluşturup  ve sonra remainignSeats 0 ve canRegister false olmalıdır", async () => {
    const eventResponse = await request(app).post("/events").send({
        startsAt: new Date().toISOString(),
        title: "Test Title",
        capacity: 1,
        status: "Open",
    });
    expect(eventResponse.status).toBe(201);
    const eventId = eventResponse.body.id;

    const registrationResponse = await request(app)
        .post(`/events/${eventId}/registrations`)
        .send({
            name: "Ayşe Yılmaz",
            email: "ayse@example.com",
        });
    expect(registrationResponse.status).toBe(201);

    const availabilityResponse = await request(app).get(
        `/events/${eventId}/availability`,
    );

    expect(availabilityResponse.body.remainingSeats).toBe(0);
    expect(availabilityResponse.body.canRegister).toBe(false);
    expect(availabilityResponse.status).toBe(200);
    expect(availabilityResponse.body.status).toBe("SoldOut");
});
test("Event 2 için canRegister false olmalıdır", async () => {
    const response = await request(app).get("/events/2/availability");

    expect(response.status).toBe(200);
    expect(response.body.canRegister).toBe(false);
});
test("Event 1 için remainingSeats 50 olmalıdır", async () => {
    const response = await request(app).get("/events/1/availability");

    expect(response.status).toBe(200);
    expect(response.body.remainingSeats).toBe(50);
});
test("404 dönmelidir", async () => {
    const response404 = await request(app).get("/events/999/availability");
    expect(response404.status).toBe(404);
});

test("400 dönmelidir", async () => {
    const response400 = await request(app).get("/events/asd/availability");
    expect(response400.status).toBe(400);
});
