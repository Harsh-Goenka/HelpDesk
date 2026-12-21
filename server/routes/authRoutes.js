import express from "express";
import { getMe, loginUser, logout, registerUser, setPassword } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/set-password", setPassword);
router.post("/logout", logout);
router.get("/me", protect, getMe);

export default router;
