import { beforeEach, expect, test, vi } from "vitest";
import request from "supertest";
import app from "../src/app.js";

vi.mock("../src/repositories/eventRepository.js", async (importOriginal) => {
    const actual = await importOriginal<typeof import("../src/repositories/eventRepository.js")>();

    return {
        ...actual,
        updateEventTitleInDB: vi.fn(),
        updateEventCapacityInDB: vi.fn(),
        updateEventStartsAtInDB: vi.fn(),
    };
});

import {
    updateEventCapacityInDB,
    updateEventStartsAtInDB,
    updateEventTitleInDB,
} from "../src/repositories/eventRepository.js";

const mockedUpdateEventTitleInDB = vi.mocked(updateEventTitleInDB);
const mockedUpdateEventCapacityInDB = vi.mocked(updateEventCapacityInDB);
const mockedUpdateEventStartsAtInDB = vi.mocked(updateEventStartsAtInDB);

beforeEach(() => {
    vi.clearAllMocks();
});

test("DB Event başlığını trim edip 200 ve güncellenen ID'yi döndürmeli", async () => {
    mockedUpdateEventTitleInDB.mockResolvedValueOnce(7);

    const response = await request(app)
        .patch("/events/db/7")
        .send({ title: "  Yeni başlık  " });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: 7 });
    expect(mockedUpdateEventTitleInDB).toHaveBeenCalledWith(7, "Yeni başlık");
});

test("DB Event bulunamazsa 404 dönmeli", async () => {
    mockedUpdateEventTitleInDB.mockResolvedValueOnce(null);

    const response = await request(app)
        .patch("/events/db/7")
        .send({ title: "Yeni başlık" });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Event bulunamadı.");
});

test("DB Event kapasitesini güncelleyip 200 ve ID dönmeli", async () => {
    mockedUpdateEventCapacityInDB.mockResolvedValueOnce("updated");

    const response = await request(app)
        .patch("/events/db/7")
        .send({ capacity: 12 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: 7 });
    expect(mockedUpdateEventCapacityInDB).toHaveBeenCalledWith(7, 12);
});

test("DB Event kapasitesi kayıt sayısından azsa 409 dönmeli", async () => {
    mockedUpdateEventCapacityInDB.mockResolvedValueOnce("capacity-too-low");

    const response = await request(app)
        .patch("/events/db/7")
        .send({ capacity: 2 });

    expect(response.status).toBe(409);
    expect(mockedUpdateEventCapacityInDB).toHaveBeenCalledWith(7, 2);
});

test("kapasite güncellenirken Event bulunamazsa 404 dönmeli", async () => {
    mockedUpdateEventCapacityInDB.mockResolvedValueOnce("not-found");

    const response = await request(app)
        .patch("/events/db/999")
        .send({ capacity: 12 });

    expect(response.status).toBe(404);
});

test("DB Event başlangıç tarihini güncelleyip 200 ve ID dönmeli", async () => {
    mockedUpdateEventStartsAtInDB.mockResolvedValueOnce(7);

    const startsAt = "2027-01-15T10:30:00.000Z";
    const response = await request(app)
        .patch("/events/db/7")
        .send({ startsAt });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: 7 });
    expect(mockedUpdateEventStartsAtInDB).toHaveBeenCalledWith(7, startsAt);
});

test("geçersiz startsAt için 400 dönmeli", async () => {
    const response = await request(app)
        .patch("/events/db/7")
        .send({ startsAt: "not-a-date" });

    expect(response.status).toBe(400);
    expect(mockedUpdateEventStartsAtInDB).not.toHaveBeenCalled();
});

test("startsAt güncellenirken Event bulunamazsa 404 dönmeli", async () => {
    mockedUpdateEventStartsAtInDB.mockResolvedValueOnce(null);

    const response = await request(app)
        .patch("/events/db/999")
        .send({ startsAt: "2027-01-15T10:30:00.000Z" });

    expect(response.status).toBe(404);
});

test("birden fazla DB Event alanı aynı istekte güncellenmek istenirse 400 dönmeli", async () => {
    const response = await request(app)
        .patch("/events/db/7")
        .send({ title: "Yeni başlık", startsAt: "2027-01-15T10:30:00.000Z" });

    expect(response.status).toBe(400);
    expect(mockedUpdateEventTitleInDB).not.toHaveBeenCalled();
    expect(mockedUpdateEventStartsAtInDB).not.toHaveBeenCalled();
});

test.each(["", "   ", 123, null])(
    "geçersiz title (%s) için 400 dönmeli",
    async (title) => {
        const response = await request(app)
            .patch("/events/db/7")
            .send({ title });

        expect(response.status).toBe(400);
        expect(mockedUpdateEventTitleInDB).not.toHaveBeenCalled();
    },
);

test.each([0, -1, 1.5, "10", null])(
    "geçersiz capacity (%s) için 400 dönmeli",
    async (capacity) => {
        const response = await request(app)
            .patch("/events/db/7")
            .send({ capacity });

        expect(response.status).toBe(400);
        expect(mockedUpdateEventCapacityInDB).not.toHaveBeenCalled();
    },
);

test("geçersiz Event ID için middleware 400 dönmeli", async () => {
    const response = await request(app)
        .patch("/events/db/invalid")
        .send({ title: "Yeni başlık" });

    expect(response.status).toBe(400);
    expect(mockedUpdateEventTitleInDB).not.toHaveBeenCalled();
});

test("repository hatasını merkezi hata yönetimine aktarmalı", async () => {
    mockedUpdateEventTitleInDB.mockRejectedValueOnce(new Error("DB error"));

    const response = await request(app)
        .patch("/events/db/7")
        .send({ title: "Yeni başlık" });

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Sunucu Hatası");
});

test("kapasite repository hatasını merkezi hata yönetimine aktarmalı", async () => {
    mockedUpdateEventCapacityInDB.mockRejectedValueOnce(new Error("DB error"));

    const response = await request(app)
        .patch("/events/db/7")
        .send({ capacity: 12 });

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Sunucu Hatası");
});