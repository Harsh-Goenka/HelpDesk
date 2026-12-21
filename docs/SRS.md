# HelpDesk: software requirements

What the system must do, for whom, and how each requirement is checked. For how it is built, read the [system design](DESIGN.md).

## 1. Purpose

Small teams often handle support in email and chat. Messages get lost, two people answer the same one, and nobody can say what is still open.

HelpDesk puts every request in one list. Each has one owner, one status and one conversation.

## 2. Who uses it

| Role | What they need |
|---|---|
| **User** | Report a problem, follow it and reply |
| **Agent** | See what is waiting, take a ticket, answer and close it |
| **Admin** | See everything, assign work, reopen tickets and add team members |

## 3. What it must do

"Test" means an automated test covers it. "Manual" means it was checked by hand in a browser.

### Accounts

| ID | Requirement | Checked by |
|---|---|---|
| A1 | Anyone can register, always as a user | Test |
| A2 | A login lasts 30 days, or until the person logs out | Test |
| A3 | Admins add agents and admins by email invite | Test |
| A4 | An invited person sets their own password with a link that works once and lasts 24 hours | Test |

### Tickets

| ID | Requirement | Checked by |
|---|---|---|
| T1 | A logged-in person can open a ticket with a title and description | Test |
| T2 | Users see only their own tickets | Test |
| T3 | Agents see unassigned tickets, tickets assigned to them and tickets they opened | Test |
| T4 | Admins see every ticket | Test |
| T5 | An agent can take a free ticket but cannot give one to somebody else | Test |
| T6 | An admin can assign a new ticket to any agent or admin | Test |
| T7 | A ticket can be closed only after at least one comment | Test |
| T8 | Only an admin can reopen a closed ticket | Test |
| T9 | Anyone who can see an open ticket can comment on it | Test |
| T10 | The list loads 10 tickets at a time | Test |

## 4. How well it must do it

| ID | Quality | What it means here | Checked by |
|---|---|---|---|
| Q1 | Privacy | A ticket you may not see looks the same as one that does not exist | Test |
| Q2 | Safe edits | If several people change a ticket at once, no change is lost silently | Test |
| Q3 | Safe retries | A double click or a resent request creates one ticket | Test |
| Q4 | Secrecy | Password hashes never leave the server, and passwords are never emailed | Test |
| Q5 | Fair use | Each network address gets 60 requests a minute from each running copy of the API | Manual |
| Q6 | Clear errors | Every error is a short message. Technical details stay in the server log | Test |
| Q7 | Cost | The demo runs on free plans | Manual |

## 5. Limits we accept

- Uses MongoDB, Express, React and Node.js.
- Works in current versions of Chrome, Edge, Firefox and Safari.
- The free host starts the API when it is needed, so the first request after a quiet time takes a little longer.

## 6. Not included

Live chat, file attachments, email replies, deadlines and reports. Some are planned in the [system design](DESIGN.md#10-limits-and-what-comes-next).
