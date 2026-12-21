import Ticket from "../models/ticketModel.js";
import User from "../models/userModel.js";

const PASSWORD = "password123"; // Shown on the login page on purpose.
const PEOPLE = [
    { name: "Demo User", email: "user@example.com", role: "user" },
    { name: "Demo Agent", email: "agent@example.com", role: "agent" },
    { name: "Demo Admin", email: "admin@example.com", role: "admin" },
];

// Adds the demo accounts and a few tickets. Safe to run on every start.
export async function seedDemo() {
    const [user, agent] = await Promise.all(
        PEOPLE.map(async (person) =>
            (await User.findOne({ email: person.email })) ??
            User.create({ ...person, password: PASSWORD, demo: true })
        )
    );
    if (await Ticket.exists({ user: user._id })) return;
    await Ticket.create([
        { user: user._id, title: "Cannot open last month's invoice", description: "The PDF link shows a blank page in Chrome. It worked last week." },
        {
            user: user._id, title: "Change the email on my account", status: "assigned", assignedTo: agent._id,
            description: "I no longer use my college email. Please move the account to my new one.",
            comments: [{ user: agent._id, text: "Sure. Please confirm the new address here and I will update it." }],
        },
        {
            user: user._id, title: "Card reader offline at the front desk", status: "closed", assignedTo: agent._id,
            description: "The reader has shown a red light since this morning.",
            comments: [{ user: agent._id, text: "The USB cable was loose. It is working again, so I am closing this." }],
        },
    ]);
}
