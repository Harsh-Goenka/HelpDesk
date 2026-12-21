import express from "express";
import { createAgent, getAgents } from "../controllers/userController.js";
import { admin, protect, staff } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/agents", protect, staff, getAgents);
router.post("/create-agent", protect, admin, createAgent);

export default router;
