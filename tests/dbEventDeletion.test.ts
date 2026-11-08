import { beforeEach, expect, test, vi } from "vitest";
import request from "supertest";
import app from "../src/app.js";

vi.mock("../src/repositories/eventRepository.js", async (importOriginal) => {
    const actual = await importOriginal<typeof import("../src/repositories/eventRepository.js")>();

    return {
        ...actual,
        deleteEventFromDB: vi.fn(),
    };
});

import { deleteEventFromDB } from "../src/repositories/eventRepository.js";

const mockedDeleteEventFromDB = vi.mocked(deleteEventFromDB);

beforeEach(() => {
    vi.clearAllMocks();
});

test("kayıtsız DB Event silinince 204 dönmeli", async () => {
    mockedDeleteEventFromDB.mockResolvedValueOnce("deleted");

    const response = await request(app).delete("/events/db/42");

    expect(response.status).toBe(204);
    expect(mockedDeleteEventFromDB).toHaveBeenCalledWith(42);
});

test("aynı DB Event yeniden silinince 404 dönmeli", async () => {
    mockedDeleteEventFromDB
        .mockResolvedValueOnce("deleted")
        .mockResolvedValueOnce("not-found");

    const firstResponse = await request(app).delete("/events/db/42");
    const secondResponse = await request(app).delete("/events/db/42");

    expect(firstResponse.status).toBe(204);
    expect(secondResponse.status).toBe(404);
    expect(secondResponse.body.message).toBe("Event bulunamadı.");
});

test("kayıtlı DB Event (id = 1) silinince 409 dönmeli", async () => {
    mockedDeleteEventFromDB.mockResolvedValueOnce("has-registrations");

    const response = await request(app).delete("/events/db/1");

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Eventte registrations var");
    expect(mockedDeleteEventFromDB).toHaveBeenCalledWith(1);
});