import express from "express";

const app = express();
app.use(express.json());

//Tipler
type EventStatus = "Draft" | "Open" | "SoldOut" | "Cancelled" | "Completed";
type Event = {
    id: number;
    title: string;
    capacity: number;
    status: EventStatus;
};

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
        title: "JavaScript Istanbul Meetup",
        capacity: 50,
        status: "Open",
    },
    {
        id: 2,
        title: "Backend Developers Conference",
        capacity: 120,
        status: "Draft",
    },
];

//Fonksiyonlar
function isEventStatus(value: unknown): value is EventStatus {
    return typeof value === "string" && VALID_STATUSES.includes(value);
}
// Routes
app.get("/events/:id", (req, res) => {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({ message: "Geçersiz event ID." });
    }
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
    const { title, capacity, status } = req.body;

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
    const newEvent: Event = {
        id: events.length + 1,
        title: title.trim(),
        capacity,
        status,
    };
    events.push(newEvent);
    res.status(201).json(newEvent);
});

app.listen(3000);
