import express from "express";
import {
    addComment,
    createTicket,
    getTicketById,
    getTickets,
    updateTicket,
} from "../controllers/ticketController.js";
import { protect } from "../middleware/authMiddleware.js";
import { idempotencyCheck } from "../middleware/idempotencyMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/", idempotencyCheck, createTicket);
router.get("/", getTickets);
router.get("/:id", getTicketById);
router.patch("/:id", updateTicket);
router.post("/:id/comments", idempotencyCheck, addComment);

export default router;
