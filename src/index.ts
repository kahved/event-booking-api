import express from "express";
import type {
    Request,
    Response,
    NextFunction,
    ErrorRequestHandler,
} from "express";

const app = express();
app.use((req, res, next) => {
    console.log(req.method, req.path, "Middleware çalıştı");
    next();
});
app.use(express.json());

//Tipler
type EventStatus = "Draft" | "Open" | "SoldOut" | "Cancelled" | "Completed";
type Event = {
    id: number;
    startsAt: string;
    title: string;
    capacity: number;
    status: EventStatus;
};
type EventUpdate = Partial<Omit<Event, "id">>;

//Değişkenler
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

//Fonksiyonlar
function isEventStatus(value: unknown): value is EventStatus {
    return typeof value === "string" && VALID_STATUSES.includes(value);
}
function getNextEventId(events: Event[]): number {
    return events.length > 0 ? Math.max(...events.map((evn) => evn.id)) + 1 : 1;
}

function validateEventId(req: Request, res: Response, next: NextFunction) {
    const eventId = Number(req.params.id);

    if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({
            message: "Geçersiz event ID.",
        });
    }

    next();
}
// Routes

app.get("/events/:id", validateEventId, (req, res) => {
    const eventId = Number(req.params.id);
    const event = events.find((evn) => evn.id === eventId);

    if (!event) {
        return res.status(404).json({ message: "ID bulunamadı." });
    }
    res.json(event);
});
app.get("/events", (req, res) => {
    res.json(events);
});

app.post("/events", (req, res) => {
    const { title, capacity, status, startsAt } = req.body;

    if (!title || typeof title !== "string" || title.trim() === "") {
        return res.status(400).json({
            message: 'Geçerli bir "title" alanı zorunludur ve boş olamaz.',
        });
    }

    if (
        typeof capacity !== "number" ||
        !Number.isInteger(capacity) ||
        capacity <= 0
    ) {
        return res.status(400).json({
            message: 'Geçersiz "capacity" değeri.',
        });
    }

    if (!isEventStatus(status)) {
        return res.status(400).json({
            message: `Geçersiz "status" değeri. Kullanılabilir değerler: ${VALID_STATUSES.join(", ")}`,
        });
    }
    if (typeof startsAt !== "string" || Number.isNaN(Date.parse(startsAt))) {
        return res.status(400).json({ message: "Geçersiz Start değeri" });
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

app.patch("/events/:id", validateEventId, (req, res) => {
    const eventId = Number(req.params.id);
    const event = events.find((evn) => evn.id === eventId);
    if (!event) {
        return res.status(404).json({ message: "ID bulunamadı." });
    }

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return res.status(400).json({ message: "Geçersiz güncelleme verisi." });
    }

    const allowedFields = ["title", "capacity", "startsAt", "status"];
    const fields = Object.keys(req.body);
    if (fields.length === 0) {
        return res
            .status(400)
            .json({ message: "En az bir alan gönderilmelidir." });
    }

    const invalidField = fields.find((field) => !allowedFields.includes(field));
    if (invalidField) {
        return res.status(400).json({
            message: `Güncellenemeyen alan: "${invalidField}".`,
        });
    }

    const update: EventUpdate = {};

    if (fields.includes("title")) {
        const { title } = req.body;
        if (typeof title !== "string" || title.trim() === "") {
            return res.status(400).json({
                message: 'Geçerli bir "title" alanı boş olamaz.',
            });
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
            return res.status(400).json({
                message: 'Geçersiz "capacity" değeri.',
            });
        }
        update.capacity = capacity;
    }

    if (fields.includes("startsAt")) {
        const { startsAt } = req.body;
        if (
            typeof startsAt !== "string" ||
            Number.isNaN(Date.parse(startsAt))
        ) {
            return res.status(400).json({ message: "Geçersiz Start değeri" });
        }
        update.startsAt = startsAt;
    }

    if (fields.includes("status")) {
        const { status } = req.body;
        if (!isEventStatus(status)) {
            return res.status(400).json({ message: "Geçersiz status değeri" });
        }
        if (event.status === "Cancelled" || event.status === "Completed") {
            return res
                .status(400)
                .json({ message: "Status değeri güncellenemez." });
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
            return res
                .status(400)
                .json({ message: "Status değeri güncellenemez." });
        }
    }
    Object.assign(event, update);
    res.json(event);
});

app.delete("/events/:id", validateEventId, (req, res) => {
    const eventId = Number(req.params.id);
    const eventIndex = events.findIndex((evn) => evn.id === eventId);
    if (eventIndex === -1) {
        return res.status(404).json({ message: "ID bulunamadı." });
    }

    events.splice(eventIndex, 1);
    return res.status(204).send();
});
app.get("/crash-test", (req, res, next) => {
    next(new Error("Test error"));
});

const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
    console.error(err);
res.status(500).json({message: "Sunucu Hatası"})
}

app.use(errorHandler);
app.listen(3000);
