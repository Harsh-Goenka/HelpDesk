import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

export const protect = async (req, res, next) => {
    let id;
    try {
        ({ id } = jwt.verify(req.cookies.token, process.env.JWT_SECRET));
    } catch {
        return res.status(401).json({ message: "Please log in." });
    }
    req.user = await User.findById(id);
    if (!req.user) return res.status(401).json({ message: "Please log in." });
    next();
};

export const admin = (req, res, next) => {
    if (req.user.role === "admin") return next();
    res.status(403).json({ message: "Only admins can do this." });
};

export const staff = (req, res, next) => {
    if (req.user.role === "admin" || req.user.role === "agent") return next();
    res.status(403).json({ message: "Only agents and admins can do this." });
};
