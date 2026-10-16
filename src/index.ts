/* import app from "./app.js";
import { loadEnvFile } from "node:process";

loadEnvFile();

function port() {
    if (process.env.PORT === undefined) {
        return 3000;
    }

    const processNumbered = Number(process.env.PORT);
    if (
        !Number.isInteger(processNumbered) ||
        processNumbered <= 0 ||
        processNumbered > 65535
    ) {
        return false;
    }

    return processNumbered;
}
const selectedPort = port();
if (!selectedPort) {
    throw new Error("Port geçersiz");
} else {
    app.listen(selectedPort);
}

 */


import app from "./app.js";
import { loadEnvFile } from "node:process";

loadEnvFile();

// PORT tanımlı değilse 3000 kullan.
const port = Number(process.env.PORT ?? 3000);

// Port geçerli mi?
if (
    !Number.isInteger(port) ||
    port <= 0 ||
    port > 65535
) {
    throw new Error("Port geçersiz");
}

// Sunucuyu başlat.
app.listen(port);