@'
# Assignment 1: Address Book

Full-stack Address Book application built with **React (Vite)**, **Node.js (Express)**, and **MySQL**.

## Tech Stack
- **Frontend:** React + Vite + Axios (`http://localhost:5173`)
- **Backend:** Node.js + Express + `mysql2` (`http://localhost:4000`)
- **Database:** MySQL (`internship_address_book`)

## Database Schema
- `contacts` — Contact details (`first_name`, `last_name`, `email`, `phone`, `company_name`, `city`, `notes`).
- `tags` — Unique contact tags (e.g., `Client`, `Team`, `Friend`).
- `contact_tags` — Many-to-many junction table linking `contacts` and `tags` with `ON DELETE CASCADE`.

## API Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check and DB connectivity |
| `GET` | `/api/contacts` | List contacts (supports `?search=` and `?tag_id=`) |
| `POST` | `/api/contacts` | Create a contact with optional `tag_ids` |
| `PUT` | `/api/contacts/:id` | Update contact details and replace tags |
| `DELETE` | `/api/contacts/:id` | Delete a contact |
| `GET` | `/api/tags` | List all tags |
| `POST` | `/api/tags` | Create a new tag |

## How to Run
1. **Backend:** `cd D:\internship_address_book\backend && node src/server.js`
2. **Frontend:** `cd D:\internship_address_book\frontend && npm run dev`
'@ | Set-Content -Path "D:\internship_address_book\docs\README.md" -Encoding UTF8