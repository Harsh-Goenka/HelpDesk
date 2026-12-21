# HelpDesk: system design

How HelpDesk is built, why, and what is still missing. The [requirements](SRS.md) say what it must do.

## 1. The approach

The screens of a ticket system are simple. The hard part is what happens when people share tickets:

- Who is allowed to see this ticket, and who may change it?
- What if two agents take it in the same second?
- What if a request is sent twice?

So the work went into the server first. Each of those questions has one place in the code that answers it, and a test that tries to break it.

## 2. Architecture

![The browser loads the app from GitHub Pages and talks to the API on Vercel, which uses MongoDB Atlas and Gmail](diagrams/architecture.svg)

| Part | Built with | Responsible for |
|---|---|---|
| **Website** | React 19, React Router, Tailwind CSS 4, Vite | Screens and forms |
| **API** | Node.js, Express 5 | Rules, login and data |
| **Database** | MongoDB with Mongoose | Users, tickets, saved request keys |
| **Email** | Nodemailer with Gmail | Invite links |

The website hides buttons that a person cannot use, but that is only for convenience. The API checks every rule again, because anyone can call it directly.

## 3. The life of a ticket

![A ticket goes from new to assigned to closed. An admin can reopen it](diagrams/lifecycle.svg)

A ticket needs a comment before it can be closed, so its owner always learns what happened.

## 4. Data model

![Users open tickets and are assigned to them. Tickets contain comments. Request keys are stored separately](diagrams/data.svg)

Comments are stored inside their ticket because they are always read together. The price is MongoDB's limit of 16 MB for one document, which a normal conversation will not reach.

## 5. Who can do what

| Action | Owner | Agent, free ticket | Agent, own ticket | Agent, someone else's | Admin |
|---|---|---|---|---|---|
| Read and comment | Yes | Yes | Yes | No | Yes |
| Take or assign | No | To themselves | Already theirs | No | To anyone |
| Close | No | Yes | Yes | No | Yes |
| Reopen | No | No | No | No | Yes |

The rules live in one small file, `server/utils/ticketAccess.js`. Every ticket route uses it.

If you may not see a ticket, the API answers `404`, the same as for a ticket that does not exist. A `403` would confirm that the ticket is real.

## 6. Two people, one ticket

![Two agents open the same version. The first save wins and the second is told to refresh](diagrams/conflict.svg)

Each ticket has a version number that goes up on every change. An edit says which version it was based on, and the database writes it **only if that version is still current**.

The check and the write must be one step. Reading the version, comparing it in code and then saving leaves a gap in which someone else can save. A test sends five agents to take one ticket at the same moment and expects exactly one to get it.

Comments work differently. Two comments do not conflict, so they are added directly in the database and both are kept.

| Option | Why it was not used |
|---|---|
| Last save wins | Someone's work disappears and nobody is told |
| Lock the ticket while it is open | A closed laptop would keep it locked |

## 7. The same request, twice

A person double-clicks, or the network drops and the browser sends the form again. Without care, that makes two tickets.

The website sends a random key with each form. The API stores the key before doing the work, and a unique index lets only the first request through. A repeat gets the first answer back.

- **The key belongs to one user and one route.** Otherwise, two people who sent the same key would see each other's answer.
- **A key is tied to its content.** Reusing it for a different request is refused.
- **Failed requests are forgotten**, so they can be tried again.
- **Keys delete themselves** after 24 hours.

They are kept in the database and not in memory, so they survive a restart and work when several copies of the API are running.

## 8. Security

| Risk | Protection |
|---|---|
| **Stolen database** | Passwords are hashed with bcrypt. Invite links are stored only as SHA-256 hashes |
| **Script reading the login** | The login token is in an `HttpOnly` cookie that scripts cannot read |
| **Registering as an admin** | The role in a sign-up request is ignored |
| **Database query sent as an email or password** | Only text is accepted |
| **Hash sent by mistake** | Queries leave the hash out, and it is removed again before any answer is sent |
| **Invite link in server logs** | The secret comes after `#`, which browsers do not send to servers |
| **Misuse of the public demo admin** | Demo accounts cannot send invites |
| **Too many requests** | 60 a minute for each network address, on each running copy of the API |

## 9. What was wrong before, and what it taught me

An earlier version had these problems. Each one is fixed and has a test.

**Anyone could close anyone's ticket.** The page hid the button, so it looked safe. The API never checked. *Hiding a button is not a permission.*

**The version check had a gap.** It compared versions and then saved, in two steps. Status changes also did not raise the version, so most conflicts were missed. *A check and the write it protects must be one step.*

**A shared key could show a stranger's ticket.** Saved answers were looked up by key alone. *Anything you store to send again needs an owner.*

**An admin could not close an assigned ticket.** Closing also sent "assign this to me", which the API refused. *Send only what the person asked for.*

**Registering sent back the password hash**, and **new agents got their password by email**. *Secrets should have no path out.*

## 10. Limits, and what comes next

| Today | Next step |
|---|---|
| You must refresh to see new comments | Live updates with server-sent events |
| No deadlines | Response targets, with late tickets passed to an admin |
| No record of who changed what | An activity log on each ticket |
| Text only | File attachments |
| Each running copy of the API counts requests on its own | One shared counter for all copies |
| A forgotten password cannot be reset | A reset link, built like the invite link |
| A login stays valid for 30 days even if the password changes | Sessions that can be ended |

## 11. API

All paths start with `/api`. All except registering, logging in, setting a password and logging out need a login.

| Method and path | Who | What it does |
|---|---|---|
| `POST /auth/register` | Anyone | Creates a user account |
| `POST /auth/login` | Anyone | Logs in and sets the cookie |
| `POST /auth/set-password` | Invited person | Finishes an invite |
| `POST /auth/logout` | Anyone | Clears the cookie |
| `GET /auth/me` | Logged in | Returns the current person |
| `GET /tickets?limit=&offset=` | Logged in | Lists tickets you may see |
| `POST /tickets` | Logged in | Opens a ticket |
| `GET /tickets/:id` | If you may see it | Returns one ticket |
| `PATCH /tickets/:id` | Agent or admin | Changes status or assignee. Needs `version` |
| `POST /tickets/:id/comments` | If you may see it | Adds a comment |
| `GET /users/agents` | Agent or admin | Lists the team |
| `POST /users/create-agent` | Admin | Sends an invite |

Both ticket `POST` routes accept an `Idempotency-Key` header.
