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
    return events.length > 0
        ? Math.max(...events.map((evn) => evn.id)) + 1
        : 1;
}

// Event ID middleware
function validateEventId(
    req: Request,
    _res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.id);

    if (!Number.isInteger(eventId) || eventId <= 0) {
        return next(new AppError("Geçersiz event ID.", 400));
    }

    next();
}

// Routes

app.get("/events", (req, res) => {
    res.json(events);
});

app.get("/events/:id", validateEventId, (req, res, next) => {
    const eventId = Number(req.params.id);

    const event = events.find((evn) => evn.id === eventId);

    if (!event) {
        return next(new AppError("Event bulunamadı.", 404));
    }

    res.json(event);
});

app.post("/events", (req, res, next) => {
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

    if (
        typeof startsAt !== "string" ||
        Number.isNaN(Date.parse(startsAt))
    ) {
        return next(new AppError('Geçersiz "startsAt" değeri.', 400));
    }

    const newEvent: Event = {
        id: getNextEventId(events),
        title: title.trim(),
        capacity,
        status,
        startsAt,
    };

    events.push(newEvent);

    res.status(201).json(newEvent);
});

app.patch("/events/:id", validateEventId, (req, res, next) => {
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
        return next(
            new AppError("En az bir alan gönderilmelidir.", 400),
        );
    }

    const invalidField = fields.find(
        (field) => !allowedFields.includes(field),
    );

    if (invalidField) {
        return next(
            new AppError(
                `Güncellenemeyen alan: "${invalidField}".`,
                400,
            ),
        );
    }

    const update: EventUpdate = {};

    if (fields.includes("title")) {
        const { title } = req.body;

        if (typeof title !== "string" || title.trim() === "") {
            return next(
                new AppError(
                    'Geçerli bir "title" alanı boş olamaz.',
                    400,
                ),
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
            return next(
                new AppError('Geçersiz "capacity" değeri.', 400),
            );
        }

        update.capacity = capacity;
    }

    if (fields.includes("startsAt")) {
        const { startsAt } = req.body;

        if (
            typeof startsAt !== "string" ||
            Number.isNaN(Date.parse(startsAt))
        ) {
            return next(
                new AppError('Geçersiz "startsAt" değeri.', 400),
            );
        }

        update.startsAt = startsAt;
    }

    if (fields.includes("status")) {
        const { status } = req.body;

        if (!isEventStatus(status)) {
            return next(
                new AppError("Geçersiz status değeri.", 400),
            );
        }

        if (
            event.status === "Cancelled" ||
            event.status === "Completed"
        ) {
            return next(
                new AppError(
                    "Status değeri güncellenemez.",
                    400,
                ),
            );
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
            if (
                status === "Cancelled" ||
                status === "Completed"
            ) {
                update.status = status;
            }
        }

        if (update.status === undefined) {
            return next(
                new AppError(
                    "Status değeri güncellenemez.",
                    400,
                ),
            );
        }
    }

    Object.assign(event, update);

    res.json(event);
});

app.delete("/events/:id", validateEventId, (req, res, next) => {
    const eventId = Number(req.params.id);

    const eventIndex = events.findIndex(
        (evn) => evn.id === eventId,
    );

    if (eventIndex === -1) {
        return next(new AppError("Event bulunamadı.", 404));
    }

    events.splice(eventIndex, 1);

    res.status(204).send();
});

// Geçici test route'ları

app.get("/app-error-test", (req, res, next) => {
    next(new AppError("Test 404 hatası.", 404));
});

app.get("/crash-test", (req, res, next) => {
    next(new Error("Beklenmeyen test hatası."));
});

// Global error handler
const errorHandler: ErrorRequestHandler = (
    err,
    _req,
    res,
    _next,
) => {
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