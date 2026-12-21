// Who may do what with a ticket. Every ticket route uses these rules.

const sameId = (a, b) => Boolean(a && b) && a.toString() === b.toString();

export const isStaff = (user) => user.role === "agent" || user.role === "admin";

// Owners see their own tickets. Agents see free tickets and their own work. Admins see all.
export function canView(user, ticket) {
    if (user.role === "admin" || sameId(ticket.user, user._id)) return true;
    return user.role === "agent" && (!ticket.assignedTo || sameId(ticket.assignedTo, user._id));
}

// Only staff change a ticket, and an agent cannot touch another agent's ticket.
export function canManage(user, ticket) {
    return isStaff(user) && canView(user, ticket) &&
        (user.role === "admin" || !ticket.assignedTo || sameId(ticket.assignedTo, user._id));
}
