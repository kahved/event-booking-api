import express from "express";

const app = express();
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
app.get("/events/:id", (req, res) => {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || 0 >= eventId) {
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

app.listen(3000);
