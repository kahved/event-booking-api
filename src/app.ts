import express from "express";
import type {
    Request,
    Response,
    NextFunction,
    ErrorRequestHandler,
} from "express";

const app = express();

// Middleware'ler
app.use((req, res, next) => {
    console.log(req.method, req.path, "Middleware çalıştı");
    next();
});

app.use(express.json());

// Tipler
type EventStatus = "Draft" | "Open" | "SoldOut" | "Cancelled" | "Completed";

type Event = {
    id: number;
    startsAt: string;
    title: string;
    capacity: number;
    status: EventStatus;
    registeredCount: number;
};
type Registration = {
    id: number;
    eventId: number;
    name: string;
    email: string;
    registeredAt: string;
};
type DeleteEventResult = "deleted" | "not-found" | "has-registrations";
type EventUpdate = Partial<Omit<Event, "id" | "registeredCount">>;
type CreateEventInput = Omit<Event, "id" | "registeredCount">;

// Özel hata sınıfı
class AppError extends Error {
    statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.statusCode = statusCode;
    }
}

// Değişkenler
const VALID_STATUSES: string[] = [
    "Draft",
    "Open",
    "SoldOut",
    "Cancelled",
    "Completed",
];

function createInitialEvents(): Event[] {
    return [
        {
            id: 1,
            startsAt: "2026-12-10T17:00:00Z",
            title: "JavaScript Istanbul Meetup",
            capacity: 50,
            status: "Open",
            registeredCount: 0,
        },
        {
            id: 2,
            startsAt: "2026-12-10T18:00:00Z",
            title: "Backend Developers Conference",
            capacity: 120,
            status: "Draft",
            registeredCount: 0,
        },
    ];
}

const events: Event[] = createInitialEvents();
const registrations: Registration[] = [];

// Fonksiyonlar
export function resetData() {
    events.splice(0, events.length);
    events.push(...createInitialEvents());

    registrations.splice(0, registrations.length);
}
function isEventStatus(value: unknown): value is EventStatus {
    return typeof value === "string" && VALID_STATUSES.includes(value);
}

function getNextEventId(events: Event[]): number {
    return events.length > 0 ? Math.max(...events.map((evn) => evn.id)) + 1 : 1;
}
function getNextRegistrationId(registrations: Registration[]): number {
    return registrations.length > 0
        ? Math.max(...registrations.map((registration) => registration.id)) + 1
        : 1;
}
function findEventById(eventId: number): Event | undefined {
    return events.find((evn) => evn.id === eventId);
}
function getEventByIdController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.id);

    const event = findEventById(eventId);

    if (!event) {
        return next(new AppError("Event bulunamadı.", 404));
    }

    res.json(event);
}
function getAllEvents(): Event[] {
    return events;
}
function getAllEventsController(
    _req: Request,
    res: Response,
    _next: NextFunction,
) {
    res.json(getAllEvents());
}
function createEvent(input: CreateEventInput): Event {
    const newEvent: Event = {
        id: getNextEventId(events),
        title: input.title,
        capacity: input.capacity,
        status: input.status,
        startsAt: input.startsAt,
        registeredCount: 0,
    };

    events.push(newEvent);

    return newEvent;
}

function createEventController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return next(new AppError("Geçersiz event verisi.", 400));
    }

    const { title, capacity, status, startsAt } = req.body;

    if (!title || typeof title !== "string" || title.trim() === "") {
        return next(
            new AppError(
                'Geçerli bir "title" alanı zorunludur ve boş olamaz.',
                400,
            ),
        );
    }

    if (
        typeof capacity !== "number" ||
        !Number.isInteger(capacity) ||
        capacity <= 0
    ) {
        return next(new AppError('Geçersiz "capacity" değeri.', 400));
    }

    if (!isEventStatus(status)) {
        return next(
            new AppError(
                `Geçersiz "status" değeri. Kullanılabilir değerler: ${VALID_STATUSES.join(", ")}`,
                400,
            ),
        );
    }

    if (typeof startsAt !== "string" || Number.isNaN(Date.parse(startsAt))) {
        return next(new AppError('Geçersiz "startsAt" değeri.', 400));
    }

    const newEvent = createEvent({
        title: title.trim(),
        capacity,
        status,
        startsAt,
    });

    res.status(201).json(newEvent);
}
function updateEvent(eventId: number, update: EventUpdate): Event | undefined {
    const event = events.find((evn) => evn.id === eventId);

    if (!event) {
        return undefined;
    }

    Object.assign(event, update);

    return event;
}

function updateStatusLogic(
    currentStatus: EventStatus,
    newStatus: EventStatus,
): boolean {
    if (currentStatus === "Cancelled" || currentStatus === "Completed") {
        return false;
    }

    if (currentStatus === "Draft") {
        return newStatus === "Open" || newStatus === "Cancelled";
    }

    if (currentStatus === "Open") {
        return (
            newStatus === "SoldOut" ||
            newStatus === "Cancelled" ||
            newStatus === "Completed"
        );
    }

    if (currentStatus === "SoldOut") {
        return newStatus === "Cancelled" || newStatus === "Completed";
    }

    return false;
}
function updateEventController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.id);

    const event = events.find((evn) => evn.id === eventId);

    if (!event) {
        return next(new AppError("Event bulunamadı.", 404));
    }

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return next(new AppError("Geçersiz güncelleme verisi.", 400));
    }

    const allowedFields = ["title", "capacity", "startsAt", "status"];
    const fields = Object.keys(req.body);

    if (fields.length === 0) {
        return next(new AppError("En az bir alan gönderilmelidir.", 400));
    }

    const invalidField = fields.find((field) => !allowedFields.includes(field));

    if (invalidField) {
        return next(
            new AppError(`Güncellenemeyen alan: "${invalidField}".`, 400),
        );
    }

    const update: EventUpdate = {};

    if (fields.includes("title")) {
        const { title } = req.body;

        if (typeof title !== "string" || title.trim() === "") {
            return next(
                new AppError('Geçerli bir "title" alanı boş olamaz.', 400),
            );
        }

        update.title = title.trim();
    }

    if (fields.includes("capacity")) {
        const { capacity } = req.body;

        if (
            typeof capacity !== "number" ||
            !Number.isInteger(capacity) ||
            capacity <= 0
        ) {
            return next(new AppError('Geçersiz "capacity" değeri.', 400));
        }

        update.capacity = capacity;
    }

    if (fields.includes("startsAt")) {
        const { startsAt } = req.body;

        if (
            typeof startsAt !== "string" ||
            Number.isNaN(Date.parse(startsAt))
        ) {
            return next(new AppError('Geçersiz "startsAt" değeri.', 400));
        }

        update.startsAt = startsAt;
    }

    if (fields.includes("status")) {
        const { status } = req.body;

        if (!isEventStatus(status)) {
            return next(new AppError("Geçersiz status değeri.", 400));
        }
        if (!updateStatusLogic(event.status, status)) {
            return next(new AppError("Status değeri güncellenemez.", 400));
        }

        update.status = status;
    }

    const updatedEvent = updateEvent(eventId, update);

    if (!updatedEvent) {
        return next(new AppError("Event bulunamadı.", 404));
    }

    res.json(updatedEvent);
}
function deleteEvent(eventId: number): DeleteEventResult {
    const eventIndex = events.findIndex((evn) => evn.id === eventId);
    if (eventIndex === -1) {
        return "not-found";
    }
    if (
        registrations.some((registration) => registration.eventId === eventId)
    ) {
        return "has-registrations";
    }
    events.splice(eventIndex, 1);
    return "deleted";
}

function deleteEventController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.id);
    const result = deleteEvent(eventId);
    if (result === "deleted") {
        return res.status(204).send();
    }
    if (result === "not-found") {
        return next(new AppError("Event bulunamadı.", 404));
    }
    if (result === "has-registrations") {
        return next(new AppError("Eventte registrations var", 409));
    }
}

// Event ID middleware
function validateEventId(req: Request, _res: Response, next: NextFunction) {
    const eventId = Number(req.params.id);

    if (!Number.isInteger(eventId) || eventId <= 0) {
        return next(new AppError("Geçersiz event ID.", 400));
    }

    next();
}

// Routes
function createRegistration(
    event: Event,
    name: string,
    email: string,
): Registration {
    const newRegistration: Registration = {
        id: getNextRegistrationId(registrations),
        eventId: event.id,
        name: name.trim(),
        email: email.trim(),
        registeredAt: new Date().toISOString(),
    };

    registrations.push(newRegistration);
    event.registeredCount += 1;

    if (event.registeredCount >= event.capacity) {
        event.status = "SoldOut";
    }

    return newRegistration;
}
function registrationController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return next(new AppError("Geçersiz registration verisi.", 400));
    }
    const eventId = Number(req.params.id);

    const event = events.find((evn) => evn.id === eventId);
    if (!event) {
        return next(new AppError("Event bulunamadı.", 404));
    }
    if (event.status !== "Open") {
        return next(new AppError("Etkinliğe kayıt yapılamaz", 400));
    }
    if (event.registeredCount >= event.capacity) {
        return next(new AppError("Etkinliğe kapasitesi dolu", 400));
    }
    const { name, email } = req.body;

    if (typeof name !== "string" || name.trim() === "") {
        return next(new AppError("Geçersiz name bilgisi.", 400));
    }

    if (
        typeof email !== "string" ||
        email.trim() === "" ||
        !email.includes("@")
    ) {
        return next(new AppError("Geçersiz email bilgisi.", 400));
    }
    const normalizedEmail = email.trim().toLowerCase();

    const isAlreadyRegistered = registrations.some(
        (reg) =>
            reg.email.trim().toLowerCase() === normalizedEmail &&
            reg.eventId === eventId,
    );

    if (isAlreadyRegistered) {
        return next(new AppError("Zaten kayıt yaptırdınız.", 409));
    }

    const newRegistration = createRegistration(
        event,
        name.trim(),
        normalizedEmail,
    );

    return res.status(201).json(newRegistration);
}
function deleteRegistration(event: Event, registration: Registration) {
    const index = registrations.findIndex((r) => r.id === registration.id);
    if (index !== -1) {
        registrations.splice(index, 1);
    }

    event.registeredCount = Math.max(0, event.registeredCount - 1);
    if (event.status === "SoldOut" && event.registeredCount < event.capacity) {
        event.status = "Open";
    }
}
function deleteRegistrationController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.eventId);
    const registrationId = Number(req.params.registrationId);

    if (!Number.isInteger(eventId) || eventId <= 0) {
        return next(new AppError("Geçersiz event ID.", 400));
    }

    if (!Number.isInteger(registrationId) || registrationId <= 0) {
        return next(new AppError("Geçersiz event reg ID.", 400));
    }

    const event = events.find((evn) => evn.id === eventId);
    if (!event) {
        return next(new AppError("Event bulunamadı.", 404));
    }
    const registration = registrations.find(
        (rgs) => rgs.id === registrationId && rgs.eventId === eventId,
    );
    if (!registration) {
        return next(new AppError("Bu etkinliğe ait kayıt bulunamadı.", 404));
    }

    deleteRegistration(event, registration);
    return res.status(204).send();
}
app.get("/events", getAllEventsController);

app.get("/events/:id", validateEventId, getEventByIdController);

app.post("/events", createEventController);

app.post("/events/:id/registrations", validateEventId, registrationController);

app.patch("/events/:id", validateEventId, updateEventController);

app.delete("/events/:id", validateEventId, deleteEventController);

app.delete(
    "/events/:eventId/registrations/:registrationId",
    deleteRegistrationController,
);

// Global error handler
const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);

    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            message: err.message,
        });

        return;
    }

    res.status(500).json({
        message: "Sunucu Hatası",
    });
};

app.use(errorHandler);

export default app;
