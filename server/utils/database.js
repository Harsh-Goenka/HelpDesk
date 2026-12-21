import mongoose from "mongoose";
import { seedDemo } from "./demo.js";

let ready;

async function open() {
    await mongoose.connect(process.env.MONGO_URL);
    if (process.env.DEMO === "true") await seedDemo();
}

// Connects once and shares that connection. A failed attempt is forgotten, so the next call tries again.
export function connectDatabase() {
    ready ??= open().catch((error) => {
        ready = undefined;
        throw error;
    });
    return ready;
}
