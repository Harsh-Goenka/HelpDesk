import mongoose from "mongoose";

const idempotencySchema = new mongoose.Schema({
    // User, route and key together, so one user can never reach another's response.
    scope: { type: String, required: true, unique: true },
    requestHash: { type: String, required: true },
    status: { type: Number, default: null },
    body: { type: mongoose.Schema.Types.Mixed, default: null },
    createdAt: { type: Date, default: Date.now, expires: 24 * 60 * 60 },
});

export default mongoose.model("IdempotencyKey", idempotencySchema);
