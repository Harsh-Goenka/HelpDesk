# HelpDesk

**A support ticket system where two agents can't grab the same ticket, and nobody can open a ticket that isn't theirs.**

[Open the app](https://harsh-goenka.github.io/HelpDesk/) | [Read the documentation](https://harsh-goenka.github.io/HelpDesk/docs/) | [Requirements (SRS)](docs/SRS.md) | [System design](docs/DESIGN.md)

The login page has a demo user, agent and admin. The free server sleeps when unused, so the first login can take about a minute.

![An agent's view of a ticket, with the controls, the description and a comment](docs/images/ticket.png)

## What it does

| Role | Can do |
|---|---|
| **User** | Open tickets, follow them and reply |
| **Agent** | See waiting tickets, take one, answer and close it |
| **Admin** | See everything, assign work, reopen tickets and invite the team |

## The parts worth a look

- **Two people editing at once.** Every ticket has a version, and the database saves an edit only if that version is still current. A test sends five agents after one ticket at the same moment, and exactly one gets it.
- **The same form sent twice.** A double click or a resend creates one ticket. The first answer is saved and returned again, only to the person who sent it.
- **Permissions on the server.** One small file decides who can see and change a ticket. Hidden tickets answer `404`, so nobody can find out which ones exist.
- **Invites without passwords.** New agents get a link that works once and set their own password.

## How it fits together

![The browser loads the app from GitHub Pages and talks to the API on Render, which uses MongoDB Atlas and Gmail](docs/diagrams/architecture.svg)

**Website:** React 19, React Router, Tailwind CSS 4, Vite. **API:** Node.js, Express 5, Mongoose. **Database:** MongoDB.

![A ticket goes from new to assigned to closed. An admin can reopen it](docs/diagrams/lifecycle.svg)

## Documentation

| Document | What it covers |
|---|---|
| [Requirements (SRS)](docs/SRS.md) | Who it is for, 14 features and 7 quality goals, and how each is checked |
| [System design](docs/DESIGN.md) | Approach, architecture, data model, permissions, conflicts, security, past mistakes, limits and the API |

## Run it on your computer

You need Node.js 22 and MongoDB.

```bash
git clone https://github.com/Harsh-Goenka/HelpDesk.git
cd HelpDesk/server
cp .env.example .env     # then set JWT_SECRET
npm install
npm run dev              # API on http://localhost:8080
```

In a second terminal:

```bash
cd HelpDesk/client
npm install
npm run dev              # website on http://localhost:5173
```

With `DEMO=true`, the demo accounts and a few tickets are added on the first start.

## Tests

The 22 tests call the real API with a real MongoDB. They cover permissions, conflicts, repeated requests, invites and logins.

```bash
cd server
npm test
```

They use the local database `helpdesk_test` and empty it each time. To use another one, set `TEST_MONGO_URL`. Its name must end in `_test`.

## Author

[Harsh Goenka](https://github.com/Harsh-Goenka)

Thanks to [Lakshya Gupta](https://github.com/lakshya5025/helpdesk__hackathon-project), who also published the first version of this project.
