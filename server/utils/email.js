import nodemailer from "nodemailer";

export const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: process.env.EMAIL, pass: process.env.EMAIL_PASSWORD },
});

const escapeHtml = (text) =>
    text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Sends a link to set a password. The password itself is never emailed.
export function sendInvite({ email, name, role, token, hours }) {
    const link = `${process.env.CLIENT_URL}/set-password#${token}`;
    return transporter.sendMail({
        from: `"HelpDesk" <${process.env.EMAIL}>`,
        to: email,
        subject: "Set up your HelpDesk account",
        text: `Hi ${name},\n\nYou have been added to HelpDesk as ${role}. Set your password here:\n${link}\n\nThe link works once and expires in ${hours} hours.`,
        html: `<p>Hi ${escapeHtml(name)},</p><p>You have been added to HelpDesk as ${role}.</p><p><a href="${link}">Set your password</a></p><p>The link works once and expires in ${hours} hours.</p>`,
    });
}
