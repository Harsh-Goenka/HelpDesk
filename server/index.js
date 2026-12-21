import "dotenv/config";
import express from "express";
import api from "./api.js";
import { connectDatabase } from "./utils/database.js";
import { transporter } from "./utils/email.js";

// Vercel starts the server when a request arrives, so every request waits for the database.
const server = express();
server.disable("x-powered-by");
server.use(async (req, res, next) => {
    try {
        await connectDatabase();
    } catch (error) {
        console.error("Could not reach the database:", error);
        return res.status(503).json({ message: "The service is starting. Please try again." });
    }
    next();
});
server.use(api);

// Anywhere else, connect first and then listen.
if (!process.env.VERCEL) {
    try {
        await connectDatabase();
        const port = process.env.PORT || 8080;
        server.listen(port, () => console.log(`Server is listening on port ${port}`));
        // Tickets still work without email, so a mail problem must not stop the server.
        transporter
            .verify()
            .then(() => console.log("Mail service is ready"))
            .catch((error) => console.error("Mail service is not available:", error.message));
    } catch (error) {
        console.error("Could not start the server:", error);
        process.exit(1);
    }
}

export default server;
