import express from "express";

const app = express();
app.use(express.json());

//Değişkenler
const events = [
    {
        id: 1,
        title: "JavaScript Istanbul Meetup",
    },
    {
        id: 2,
        title: "Backend Developers Conference",
    },
];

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
    const { title } = req.body;

    if (!title || typeof title !== "string" || title.trim() === "") {
        return res.status(400).json({
            message: 'Geçerli bir "title" alanı zorunludur ve boş olamaz.',
        });
    }
    const newEvent = {
        id: events.length + 1,
        title: title.trim(),
    };
    events.push(newEvent);
    res.status(201).json(newEvent);
});

app.listen(3000);
