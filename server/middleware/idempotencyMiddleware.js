import IdempotencyKey from "../models/idempotencyModel.js";
import { hash } from "../utils/tokens.js";

// Makes a repeated POST safe: the second call gets the first call's answer
// instead of creating the same thing twice. Must run after `protect`.
export const idempotencyCheck = async (req, res, next) => {
    const key = req.get("Idempotency-Key");
    if (!key) return next();
    if (key.length > 200) {
        return res.status(400).json({ message: "Idempotency-Key is too long." });
    }

    const scope = hash([req.user._id, req.method, req.originalUrl, key].join("|"));
    const requestHash = hash(JSON.stringify(req.body ?? {}));

    try {
        // The unique index decides who is first, even if two requests arrive together.
        await IdempotencyKey.create({ scope, requestHash });
    } catch (error) {
        if (error.code !== 11000) throw error;
        const saved = await IdempotencyKey.findOne({ scope });
        if (saved && saved.requestHash !== requestHash) {
            return res.status(422).json({ message: "This key was already used for a different request." });
        }
        if (saved?.status) return res.status(saved.status).json(saved.body);
        return res.status(409).json({ message: "This request is already being processed." });
    }

    const sendJson = res.json.bind(res);
    res.json = async (body) => {
        try {
            if (res.statusCode < 300) {
                const plain = JSON.parse(JSON.stringify(body));
                await IdempotencyKey.updateOne({ scope }, { status: res.statusCode, body: plain });
            } else {
                await IdempotencyKey.deleteOne({ scope }); // A failed request may be tried again.
            }
        } catch (error) {
            console.error("Could not save the idempotent response:", error);
        }
        return sendJson(body);
    };
    next();
};
