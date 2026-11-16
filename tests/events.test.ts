import { test, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { resetData } from "./postgresSetup.js";
beforeEach(async () => {
    await resetData();
});
test("GET /events 200 dönmeli ve body array olmalı", async () => {
    const response = await request(app).get("/events");

    expect(response.status).toBe(200);
    const array = Array.isArray(response.body);
    expect(array).toBe(true);
});

test("GET /events/999 404 ve hata mesajı dönmeli", async () => {
    const response = await request(app).get("/events/999");

    expect(response.body.message).toBe("Event bulunamadı.");
    expect(response.status).toBe(404);
});

test("Title boş olduğu için 400 bad request dönmeli", async () => {
    const response = await request(app).post("/events").send({
        title: "",
        capacity: 50,
        status: "Open",
        startsAt: "2026-12-10T17:00:00Z",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
        'Geçerli bir "title" alanı zorunludur ve boş olamaz.',
    );
});

test("POST /events geçerli veriyle 201 ve oluşturulan event'i dönmeli", async () => {
    const response = await request(app).post("/events").send({
        title: "Node.js Testing Workshop",
        capacity: 40,
        status: "Open",
        startsAt: "2026-12-20T18:00:00Z",
    });
    expect(response.status).toBe(201);
    expect(response.body.title).toBe("Node.js Testing Workshop");
    expect(response.body.capacity).toBe(40);
    expect(response.body.status).toBe("Open");
    expect(response.body.registeredCount).toBe(0);
    expect(typeof response.body.id).toBe("number");
});

test("Registration bulunan event silinmemeli", async () => {
    const event = "/events/1";
    const registrationUrl = "/events/1/registrations";
    const regToEv1 = await request(app).post(registrationUrl).send({
        name: "Ayşe Yılmaz",
        email: "ayse@example.com",
    });

    expect(regToEv1.status).toBe(201);
    const regId = regToEv1.body.id;
    const delEv1 = await request(app).delete(event);
    expect(delEv1.status).toBe(409);
    const getEv1 = await request(app).get(event);
    expect(getEv1.body.registeredCount).toBe(1);

    const delEv1Reg1 = await request(app).delete(`${registrationUrl}/${regId}`);

    expect(delEv1Reg1.status).toBe(204);
    const delEv1AGAIN = await request(app).delete(event);
    expect(delEv1AGAIN.status).toBe(204);
    const getEv1AGAIN = await request(app).get(event);
    expect(getEv1AGAIN.status).toBe(404);
});
