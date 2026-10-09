import { test, expect, beforeEach } from "vitest";
import request from "supertest";
import app, { resetData } from "../src/app.js";

beforeEach(() => {
    resetData();
});

test("POST registration 201 dönmeli ve kayıt sayısını artırmalı", async () => {
    const postResponse = await request(app)
        .post("/events/1/registrations")
        .send({
            name: "Ayşe Yılmaz",
            email: "AYSE@EXAMPLE.COM",
        });

    expect(postResponse.status).toBe(201);
    expect(postResponse.body.eventId).toBe(1);
    expect(postResponse.body.name).toBe("Ayşe Yılmaz");
    expect(postResponse.body.email).toBe("ayse@example.com");
    expect(typeof postResponse.body.registeredAt).toBe("string");

    const getResponse = await request(app).get("/events/1");

    expect(getResponse.status).toBe(200);
    expect(getResponse.body.registeredCount).toBe(1);
});

test("Aynı event ve email ile ikinci registration 409 dönmeli", async () => {
    const firstResponse = await request(app)
        .post("/events/1/registrations")
        .send({
            name: "Ayşe Yılmaz",
            email: "ayse@example.com",
        });

    const secondResponse = await request(app)
        .post("/events/1/registrations")
        .send({
            name: "Ayşe Yılmaz",
            email: "  AYSE@EXAMPLE.COM  ",
        });

    expect(firstResponse.status).toBe(201);
    expect(secondResponse.status).toBe(409);
    expect(secondResponse.body.message).toBe("Zaten kayıt yaptırdınız.");

    const getResponse = await request(app).get("/events/1");

    expect(getResponse.body.registeredCount).toBe(1);
});

/* POST /events — kapasitesi 2 olan event oluştur → 201
POST /events/:id/registrations — Ayşe kayıt olur → 201
POST /events/:id/registrations — Mehmet kayıt olur → 201
POST /events/:id/registrations — Zeynep kayıt olmaya çalışır → 400
GET /events/:id — registeredCount: 2, status: "SoldOut" 
{
  "title": "Backend Testing Workshop",
  "capacity": 2,
  "status": "Open",
  "startsAt": "2026-12-25T18:00:00Z"
}*/

test("Kapasite dolunca event SoldOut olmalı ve yeni kayıt reddedilmeli", async () => {
    const newEvent = await request(app).post("/events").send({
        title: "Backend Testing Workshop",
        capacity: 2,
        status: "Open",
        startsAt: "2026-12-25T18:00:00Z",
    });
    expect(newEvent.status).toBe(201);
    const newEventId = newEvent.body.id;
    const url = `/events/${newEventId}/registrations`;
    const newReg1 = await request(app).post(url).send({
        name: "Ayşe Yılmaz",
        email: "ayse@example.com",
    });
    const newReg2 = await request(app).post(url).send({
        name: "Mehmet Kaya",
        email: "mehmet@example.com",
    });
    const newReg3 = await request(app).post(url).send({
        name: "Zeynep Demir",
        email: "zeynep@example.com",
    });
    expect(newReg1.status).toBe(201);
    expect(newReg2.status).toBe(201);
    expect(newReg3.status).toBe(400);

    const updatedEvent = await request(app).get(`/events/${newEventId}`);
    expect(updatedEvent.body.registeredCount).toBe(2);
    expect(updatedEvent.body.status).toBe("SoldOut");
});

test("Kayıtlaş başarıyla oluşturulup reg 2 kere silinmemeli", async () => {
    const newEvent = await request(app).post("/events").send({
        title: "Backend Testing Workshop",
        capacity: 2,
        status: "Open",
        startsAt: "2026-12-25T18:00:00Z",
    });
    expect(newEvent.status).toBe(201);
    const newEventId = newEvent.body.id;
    const url = `/events/${newEventId}/registrations`;
    const newReg1 = await request(app).post(url).send({
        name: "Ayşe Yılmaz",
        email: "ayse@example.com",
    });
    const newReg2 = await request(app).post(url).send({
        name: "Mehmet Kaya",
        email: "mehmet@example.com",
    });
    expect(newReg1.status).toBe(201);
    expect(newReg2.status).toBe(201);
    const updatedEvent = await request(app).get(`/events/${newEventId}`);
    expect(updatedEvent.body.registeredCount).toBe(2);
    expect(updatedEvent.body.status).toBe("SoldOut");
    const newReg1Id = newReg1.body.id;
    const deleteUrl = `/events/${newEventId}/registrations/${newReg1Id}`;
    const deleteReg = await request(app).delete(deleteUrl);
    expect(deleteReg.status).toBe(204);
    const eventAfterDelete = await request(app).get(`/events/${newEventId}`);

    expect(eventAfterDelete.status).toBe(200);
    expect(eventAfterDelete.body.registeredCount).toBe(1);
    expect(eventAfterDelete.body.status).toBe("Open");
    const deleteRegAgain = await request(app).delete(deleteUrl);
    expect(deleteRegAgain.status).toBe(404);
});

test("Yanlış event silmesine rağmen count hala 1 olmalı ve gerçek event 204 dönmeli", async () => {
    const newReg1 = await request(app).post("/events/1/registrations").send({
        name: "Ayşe Yılmaz",
        email: "ayse@example.com",
    });
    expect(newReg1.status).toBe(201);
    const newRegId = newReg1.body.id;

    const deleteWrong = await request(app).delete(
        `/events/2/registrations/${newRegId}`,
    );
    expect(deleteWrong.status).toBe(404);
    const getEvent1 = await request(app).get("/events/1");
    expect(getEvent1.body.registeredCount).toBe(1);
    const deleteReal = await request(app).delete(
        `/events/1/registrations/${newRegId}`,
    );
    expect(deleteReal.status).toBe(204);
    const getEvent1AGAIN = await request(app).get("/events/1");
    expect(getEvent1AGAIN.body.registeredCount).toBe(0);
});
