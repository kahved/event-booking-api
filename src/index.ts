import express from "express";

const app = express();

app.get("/events", (req, res) => {
  res.json([
  {
    id: 1,
    title: "JavaScript Istanbul Meetup"
  },
  {
    id: 2,
    title: "Backend Developers Conference"
  }
]);
});

app.listen(3000);