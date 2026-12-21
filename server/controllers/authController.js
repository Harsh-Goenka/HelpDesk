import bcrypt from "bcrypt";
import User from "../models/userModel.js";
import { cookieOptions, hash, setSessionCookie } from "../utils/tokens.js";

const isText = (...values) => values.every((v) => typeof v === "string" && v.trim());
const MIN_PASSWORD = 6;

export const registerUser = async (req, res) => {
    const { name, email, password } = req.body ?? {};
    if (!isText(name, email, password)) {
        return res.status(400).json({ message: "Please fill all required fields." });
    }
    if (password.length < MIN_PASSWORD) {
        return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD} characters.` });
    }
    if (await User.exists({ email: email.trim() })) {
        return res.status(400).json({ message: "User with this email already exists." });
    }
    // The role is never read from the request, so nobody can sign up as an admin.
    const user = await User.create({ name, email, password, role: "user" });
    setSessionCookie(res, user._id).status(201).json(user);
};

export const loginUser = async (req, res) => {
    const { email, password } = req.body ?? {};
    if (!isText(email, password)) {
        return res.status(400).json({ message: "Email and password are required." });
    }
    const user = await User.findOne({ email: email.trim() }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: "Invalid email or password." });
    }
    setSessionCookie(res, user._id).json(user);
};

// Finishes an invitation: the new agent picks a password that only they know.
export const setPassword = async (req, res) => {
    const { token, password } = req.body ?? {};
    if (!isText(token, password) || password.length < MIN_PASSWORD) {
        return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD} characters.` });
    }
    // Clearing the invite in the same step means a link works once, even if opened twice.
    const user = await User.findOneAndUpdate(
        { inviteHash: hash(token), inviteExpires: { $gt: new Date() } },
        { $unset: { inviteHash: 1, inviteExpires: 1 } },
        { new: true }
    );
    if (!user) {
        return res.status(400).json({ message: "This link is invalid or has expired. Ask an admin for a new one." });
    }
    user.password = password;
    await user.save();
    setSessionCookie(res, user._id).json(user);
};

export const getMe = (req, res) => res.json(req.user);

export const logout = (req, res) =>
    res.clearCookie("token", cookieOptions).json({ message: "Logout successful." });
