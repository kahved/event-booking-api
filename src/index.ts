import app from "./app.js";
import { loadEnvFile } from "node:process";

loadEnvFile();

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error("Port geçersiz");
}

app.listen(port);
