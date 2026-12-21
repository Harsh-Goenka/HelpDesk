import mongoose from "mongoose";
import Ticket from "../models/ticketModel.js";
import User from "../models/userModel.js";
import { canManage, canView } from "../utils/ticketAccess.js";

const MAX_LIMIT = 100;
const isText = (value) => typeof value === "string" && value.trim() !== "";
const sameId = (a, b) => a?.toString() === b?.toString();
const refuse = (status, message) => Object.assign(new Error(message), { reply: status });

// Finds the ticket or answers 404. A ticket the user may not see is also a 404,
// so nobody can test which ticket ids exist.
async function findVisible(req, res) {
    const { id } = req.params;
    const ticket = mongoose.isValidObjectId(id) ? await Ticket.findById(id) : null;
    if (ticket && canView(req.user, ticket)) return ticket;
    res.status(404).json({ message: "Ticket not found." });
    return null;
}

export const createTicket = async (req, res) => {
    const { title, description } = req.body ?? {};
    if (!isText(title) || !isText(description)) {
        return res.status(400).json({ message: "Title and description are required." });
    }
    res.status(201).json(await Ticket.create({ user: req.user._id, title, description }));
};

export const getTickets = async (req, res) => {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), MAX_LIMIT);
    const offset = Math.max(Number.parseInt(req.query.offset, 10) || 0, 0);

    let query = { user: req.user._id };
    if (req.user.role === "admin") query = {};
    if (req.user.role === "agent") {
        query = { $or: [{ assignedTo: req.user._id }, { assignedTo: null }, { user: req.user._id }] };
    }
    const items = await Ticket.find(query).sort({ createdAt: -1, _id: -1 }).skip(offset).limit(limit);
    res.json({ items, next_offset: offset + items.length });
};

export const getTicketById = async (req, res) => {
    const ticket = await findVisible(req, res);
    if (ticket) res.json(await withNames(ticket));
};

// Adds the name behind each comment. Only the name and role are sent.
const withNames = (ticket) => ticket.populate("comments.user", "name role");

// Works out what an update changes, or throws with the reason it is not allowed.
async function planUpdate(user, ticket, { status, assignedTo }) {
    const changes = {};

    if (assignedTo && !sameId(assignedTo, ticket.assignedTo)) {
        if (user.role === "agent" && !sameId(assignedTo, user._id)) {
            throw refuse(403, "Agents can only assign tickets to themselves.");
        }
        if (user.role === "admin" && ticket.assignedTo) {
            throw refuse(400, "This ticket is already assigned.");
        }
        const agent = mongoose.isValidObjectId(assignedTo) &&
            (await User.exists({ _id: assignedTo, role: { $in: ["agent", "admin"] } }));
        if (!agent) throw refuse(400, "Tickets can only be assigned to an agent or admin.");
        changes.assignedTo = assignedTo;
        changes.status = "assigned";
    }

    if (status !== undefined) {
        if (!["new", "assigned", "closed"].includes(status)) throw refuse(400, "Unknown status.");
        if (status === "closed" && ticket.comments.length === 0) {
            throw refuse(400, "Cannot close a ticket without any comments/resolution.");
        }
        if (ticket.status === "closed" && status !== "closed" && user.role !== "admin") {
            throw refuse(403, "Agents cannot reopen closed tickets.");
        }
        changes.status = status;
        const assignee = changes.assignedTo ?? ticket.assignedTo;
        if (status === "new") changes.assignedTo = null;
        else if (!assignee) changes.assignedTo = user._id;
    }

    if (Object.keys(changes).length === 0) throw refuse(400, "Nothing to update.");
    return changes;
}

export const updateTicket = async (req, res) => {
    const ticket = await findVisible(req, res);
    if (!ticket) return;
    if (!canManage(req.user, ticket)) {
        return res.status(403).json({ message: "Only the agent on this ticket or an admin can change it." });
    }

    const { version } = req.body ?? {};
    if (!Number.isInteger(version)) {
        return res.status(400).json({ message: "Send the ticket version you are editing." });
    }

    let changes;
    try {
        changes = await planUpdate(req.user, ticket, req.body);
    } catch (error) {
        if (!error.reply) throw error;
        return res.status(error.reply).json({ message: error.message });
    }

    // The version is checked and raised in one database step. If someone saved first,
    // the version no longer matches, nothing is written, and we answer 409.
    // `ticket.version` must match too: the rules above were checked against that copy.
    const updated = version === ticket.version &&
        (await Ticket.findOneAndUpdate(
            { _id: ticket._id, version },
            { $set: changes, $inc: { version: 1 } },
            { new: true, runValidators: true }
        ));
    if (!updated) {
        return res.status(409).json({ message: "Someone else changed this ticket. Refresh and try again." });
    }
    res.json(await withNames(updated));
};

export const addComment = async (req, res) => {
    const ticket = await findVisible(req, res);
    if (!ticket) return;
    const text = req.body?.text;
    if (!isText(text)) return res.status(400).json({ message: "Write a comment first." });

    // $push adds to the list in the database, so two comments sent together are both kept.
    const updated = await Ticket.findOneAndUpdate(
        { _id: ticket._id, status: { $ne: "closed" } },
        { $push: { comments: { text, user: req.user._id } }, $inc: { version: 1 } },
        { new: true, runValidators: true }
    );
    if (!updated) return res.status(400).json({ message: "This ticket is closed." });
    res.status(201).json((await withNames(updated)).comments);
};
