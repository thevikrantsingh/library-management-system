# Leaf & Ledger — Library Management System

A small library web application built as a software engineering exercise. It has mock users with member and librarian roles, a searchable book catalogue, borrowing, returns, and active loan tracking.

## Stack
- Angular 19 / TypeScript frontend
- Node.js / Express backend
- SQLite using better-sqlite3 (local file, no database server required)

## Requirements
- Node.js 20.11+ (Node 22 LTS recommended) and npm

## Run locally
Open two terminals from the project root.

**Terminal 1 — backend**
```bash
cd backend
npm install
npm run seed
npm start
```

**Terminal 2 — frontend**
```bash
cd frontend
npm install
npm start
```

Open http://localhost:4200. Angular proxies `/api` to `http://localhost:3000`.

Run backend tests with `cd backend && npm test`. Reset the demo database at any time with `cd backend && npm run seed` (this clears existing loans).

## Mock users
- Alex Morgan — member (user ID 1)
- Jordan Casey — member (user ID 2)
- Sam Taylor — librarian (user ID 3)

Use the dropdown at the top right. There is **no real authentication**, by design. The `x-user-id` request header selects a mock actor; never use this approach in a production application.

## Data model
- `users`: `id`, `name`, `role` (`member` / `librarian`)
- `books`: `id`, `title`, `author`, `total_copies`, `available_copies`
- `loans`: `id`, `book_id`, `member_id`, `borrowed_at`, `due_at`, nullable `returned_at`

The seed script creates 10 fictional books (including single-copy and multi-copy titles), 2 members, and 1 librarian. All names are invented.

## API endpoints
| Method | Route | Actor | Description |
|---|---|---|---|
| GET | `/api/health` | Anyone | Health check |
| GET | `/api/users` | Anyone | Mock-user dropdown |
| GET | `/api/books?search=term` | Any selected user | Search by title or author, list available copies |
| POST | `/api/books/:id/borrow` | Member | Borrow an available copy |
| GET | `/api/loans/my` | Member | Member's active loans |
| GET | `/api/loans` | Librarian | All active loans |
| POST | `/api/loans/:id/return` | Loan owner or librarian | Return a book |

All routes except `/api/users` and `/api/health` require `x-user-id`.

## Backend business logic
- Loans are due exactly **14 days** after borrowing (ISO timestamp).
- Members can hold up to **3** active loans.
- Loans are overdue when `due_at` is in the past and `returned_at` is null.
- Books with zero available copies cannot be borrowed.
- Borrow/return operations run inside SQLite write transactions. An atomic conditional update of `available_copies` means only one request can claim the last available copy.
- Members may return only their own loans. Librarians can return any active loan.

## Tradeoffs
The exercise explicitly excludes authentication, catalogue editing, payments and deployment. The Angular UI uses a small set of reusable view patterns rather than a component library. Availability is stored as a counter for quick reads; transactional changes preserve consistency. Search is deliberately simple and local.

## AI usage note
ChatGPT (OpenAI) was used to help scaffold the Angular and Express project, propose backend API and transaction logic, and draft automated tests and documentation. All code and suggested behavior should be reviewed and tested by the candidate before submission. One suggestion deliberately not followed was using a real sign-in/authentication system, because the assignment explicitly calls for selecting mock users with a dropdown and no real login. Adapt this note to accurately reflect your actual use and review process.

## Submission privacy
The assignment requests that the exercise not be shared publicly. Submit a ZIP privately or use a **private** GitHub repository. Do not publish the exercise text or solution in a public repository.
