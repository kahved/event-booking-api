import { beforeEach, expect, test, vi } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import type { Event } from "../src/types/event.js";

vi.mock("../src/repositories/eventRepository.js", async (importOriginal) => {
    const actual = await importOriginal<typeof import("../src/repositories/eventRepository.js")>();
    return {
        ...actual,
        getEventByIdFromDB: vi.fn(),
        updateEventStatusInDB: vi.fn(),
    };
});

import {
    getEventByIdFromDB,
    updateEventStatusInDB,
} from "../src/repositories/eventRepository.js";

const getDb = vi.mocked(getEventByIdFromDB);
const updateDb = vi.mocked(updateEventStatusInDB);

const draftEvent: Event = {
    id: 7,
    title: "Status Test",
    capacity: 10,
    status: "Draft",
    startsAt: "2027-01-15T18:00:00.000Z",
    registeredCount: 0,
};

beforeEach(() => {
    vi.resetAllMocks();
});

test("Draft -> Open geçişi DB'ye kaydedilmeli", async () => {
    getDb.mockResolvedValueOnce(draftEvent);
    updateDb.mockResolvedValueOnce(true);

    const response = await request(app).patch("/events/db/7").send({ status: "Open" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: 7 });
    expect(getDb).toHaveBeenCalledWith(7);
    expect(updateDb).toHaveBeenCalledWith(7, "Draft", "Open");
});

test("Draft -> Completed geçişi engellenmeli", async () => {
    getDb.mockResolvedValueOnce(draftEvent);

    const response = await request(app).patch("/events/db/7").send({ status: "Completed" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Status değeri güncellenemez.");
    expect(updateDb).not.toHaveBeenCalled();
});

test("olmayan Event için 404 dönmeli", async () => {
    getDb.mockResolvedValueOnce(null);

    const response = await request(app).patch("/events/db/777").send({ status: "Open" });

    expect(response.status).toBe(404);
    expect(updateDb).not.toHaveBeenCalled();
});

test("okuma ile güncelleme arasında durum değişirse 409 dönmeli", async () => {
    getDb.mockResolvedValueOnce(draftEvent);
    updateDb.mockResolvedValueOnce(false);

    const response = await request(app).patch("/events/db/7").send({ status: "Open" });

    expect(response.status).toBe(409);
    expect(updateDb).toHaveBeenCalledWith(7, "Draft", "Open");
});

test("geçersiz status değeri 400 olmalı ve DB sorgulanmamalı", async () => {
    const response = await request(app).patch("/events/db/7").send({ status: "Unknown" });

    expect(response.status).toBe(400);
    expect(getDb).not.toHaveBeenCalled();
});

test("bilinmeyen alan reddedilmeli, geçerli alan da güncellenmemeli", async () => {
    const response = await request(app)
        .patch("/events/db/7")
        .send({ status: "Open", ignored: "value" });

    expect(response.status).toBe(400);
    expect(getDb).not.toHaveBeenCalled();
});

test("title + status beraber gönderilememeli", async () => {
    const response = await request(app)
        .patch("/events/db/7")
        .send({ title: "New name", status: "Open" });

    expect(response.status).toBe(400);
    expect(getDb).not.toHaveBeenCalled();
});

test("boş PATCH nesnesi 400 olmalı", async () => {
    const response = await request(app).patch("/events/db/7").send({});

    expect(response.status).toBe(400);
    expect(getDb).not.toHaveBeenCalled();
});

test("beklenmedik DB hatası merkezi hata yönetimine aktarılmalı", async () => {
    getDb.mockRejectedValueOnce(new Error("DB bağlantısı kesildi"));

    const response = await request(app).patch("/events/db/7").send({ status: "Open" });

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Sunucu Hatası");
});
