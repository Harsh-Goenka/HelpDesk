import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import { seedDemo } from "./utils/demo.js";
import { transporter } from "./utils/email.js";

async function startServer() {
    try {
        await mongoose.connect(process.env.MONGO_URL);
        console.log("Database connected");
        if (process.env.DEMO === "true") await seedDemo();
        app.listen(process.env.PORT, () => {
            console.log(`Server is listening on port ${process.env.PORT}`);
        });
    } catch (error) {
        console.error("Could not start the server:", error);
        process.exit(1);
    }

    // Tickets still work without email, so a mail problem must not stop the server.
    transporter
        .verify()
        .then(() => console.log("Mail service is ready"))
        .catch((error) => console.error("Mail service is not available:", error.message));
}

startServer();
