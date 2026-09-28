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
};

type EventUpdate = Partial<Omit<Event, "id">>;
type CreateEventInput = Omit<Event, "id">;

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

const events: Event[] = [
    {
        id: 1,
        startsAt: "2026-12-10T17:00:00Z",
        title: "JavaScript Istanbul Meetup",
        capacity: 50,
        status: "Open",
    },
    {
        id: 2,
        startsAt: "2026-12-10T18:00:00Z",
        title: "Backend Developers Conference",
        capacity: 120,
        status: "Draft",
    },
];

// Fonksiyonlar
function isEventStatus(value: unknown): value is EventStatus {
    return typeof value === "string" && VALID_STATUSES.includes(value);
}

function getNextEventId(events: Event[]): number {
    return events.length > 0 ? Math.max(...events.map((evn) => evn.id)) + 1 : 1;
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

        if (event.status === "Cancelled" || event.status === "Completed") {
            return next(new AppError("Status değeri güncellenemez.", 400));
        }

        if (event.status === "Draft") {
            if (status === "Open" || status === "Cancelled") {
                update.status = status;
            }
        }

        if (event.status === "Open") {
            if (
                status === "SoldOut" ||
                status === "Cancelled" ||
                status === "Completed"
            ) {
                update.status = status;
            }
        }

        if (event.status === "SoldOut") {
            if (status === "Cancelled" || status === "Completed") {
                update.status = status;
            }
        }

        if (update.status === undefined) {
            return next(new AppError("Status değeri güncellenemez.", 400));
        }
    }

    const updatedEvent = updateEvent(eventId, update);

    if (!updatedEvent) {
        return next(new AppError("Event bulunamadı.", 404));
    }

    res.json(updatedEvent);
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
function deleteEvent(eventId: number) {
    const eventIndex = events.findIndex((evn) => evn.id === eventId);
    if (eventIndex === -1) {
        return false;
    }
    events.splice(eventIndex, 1);
    return true;
}

function deleteEventController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.id);

    if (!deleteEvent(eventId)) {
        return next(new AppError("Event bulunamadı.", 404));
    }
    res.status(204).send();
}

app.get("/events", getAllEventsController);

app.get("/events/:id", validateEventId, getEventByIdController);

app.post("/events", createEventController);

app.patch("/events/:id", validateEventId, updateEventController);

app.delete("/events/:id", validateEventId, deleteEventController);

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

app.listen(3000);
