import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import apiLimiter from "./middleware/rateLimiter.js";
import authRoutes from "./routes/authRoutes.js";
import ticketRoutes from "./routes/ticketRoutes.js";
import userRoutes from "./routes/userRoutes.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(
    cors({
        // CLIENT_URL may include a path, such as GitHub Pages. CORS needs only the origin.
        origin: new URL(process.env.CLIENT_URL).origin,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        credentials: true,
    })
);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.use("/api/", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tickets", ticketRoutes);

app.get("/", (req, res) => {
    res.send("API is running...");
});

// Every error ends here. Details go to the log, never to the browser.
app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.name === "ValidationError") {
        const first = Object.values(error.errors)[0];
        return res.status(400).json({ message: first?.message || "Invalid input." });
    }
    if (error.name === "CastError") {
        return res.status(400).json({ message: "Invalid value sent." });
    }
    if (error.code === 11000) {
        return res.status(409).json({ message: "That already exists." });
    }
    if (error.status >= 400 && error.status < 500) {
        return res.status(error.status).json({ message: "Invalid request." });
    }
    console.error(error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
});

export default app;
