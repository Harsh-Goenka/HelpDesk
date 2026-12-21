import User from "../models/userModel.js";
import { sendInvite } from "../utils/email.js";
import { hash, randomToken } from "../utils/tokens.js";

const INVITE_HOURS = 24;

export const getAgents = async (req, res) => {
    res.json(await User.find({ role: { $in: ["agent", "admin"] } }).select("name _id"));
};

// Makes `createAgent` testable without sending real email.
export const makeCreateAgent = (send) => async (req, res) => {
    // The demo admin password is public, so it must not be able to send email to strangers.
    if (req.user.demo) {
        return res.status(403).json({ message: "Inviting people is turned off in the demo account." });
    }
    const { name, email, role } = req.body ?? {};
    if (![name, email].every((v) => typeof v === "string" && v.trim())) {
        return res.status(400).json({ message: "Please fill all required fields." });
    }
    if (role !== "agent" && role !== "admin") {
        return res.status(400).json({ message: 'Role must be "agent" or "admin".' });
    }

    const token = randomToken();
    const invite = { inviteHash: hash(token), inviteExpires: new Date(Date.now() + INVITE_HOURS * 3600_000) };

    // Inviting the same person again sends a new link, as long as they never set a password.
    let user = await User.findOne({ email: email.trim() }).select("+inviteHash");
    const isNew = !user;
    if (user && !user.inviteHash) {
        return res.status(400).json({ message: "User with this email already exists." });
    }
    if (isNew) {
        // Nobody knows this password. It only fills the field until the invite is used.
        user = await User.create({ name, email, role, password: randomToken(), ...invite });
    } else {
        user.set({ name, role, ...invite });
        await user.save();
    }

    try {
        await send({ email: user.email, name: user.name, role, token, hours: INVITE_HOURS });
    } catch (error) {
        console.error("Could not send the invite:", error.message);
        if (isNew) await User.deleteOne({ _id: user._id });
        return res.status(502).json({ message: "The invite email could not be sent. Please try again." });
    }
    res.status(201).json(user);
};

export const createAgent = makeCreateAgent(sendInvite);
