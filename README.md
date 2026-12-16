# CampusFlow

CampusFlow is a full-stack academic communication and portal platform connecting **Students** and **Teachers** through real-time messaging, role-based directories, and campus management modules.

## Tech Stack
- **Frontend:** Next.js (App Router), React, Tailwind CSS, Socket.IO Client
- **Backend:** Node.js, Express, Socket.IO
- **Database:** MongoDB

## Core Features
- **Student & Teacher Portals:** Dedicated dashboards with consistent navigation, attendance, class schedule, announcements, marketplace, lost & found, and messaging views.
- **Real-Time Messaging (`Socket.IO`):** Instant message delivery (`chat:message`, `chat:new_message`), room joining (`chat:join`), and live typing indicators (`chat:typing`).
- **Role-Based Directory & Search:** Students can search and message faculty members; teachers can search and message students.
- **User-Specific Chat & Message Deletion:**
  - Delete individual sent messages in real time (`DELETE /chat/messages/:messageId` + `chat:delete_message`).
  - Clear/delete an entire conversation for the initiating user's view (`DELETE /chat/conversations/:roomId` via `deletedFor` and `clearedFor`) while preserving the conversation history for the peer.

## Security, Hardening & Monitoring
- **API & Socket Rate Limiting:** Configured `express-rate-limit` on `/users`, `/admin`, and `/chat` routes alongside per-socket message throttling in `src/routes/socket.js`.
- **Input Validation & Access Control:** Enforces email format validation, `roomId` and MongoDB `ObjectId` validation, message length constraints (`1–2000` characters), regex escaping (`escapeRegex`) to prevent injection, and participant membership checks before accessing or modifying conversations.
- **HTTP & CORS Hardening:** Disabled `x-powered-by`, restricted JSON payload sizes (`100kb`), configured request timeouts, and enforced origin-based CORS policies.
- **Structured Logging & Health Monitoring:** Emits structured JSON access and socket event logs (timestamp, request ID, status, latency, user email) and exposes `GET /health` to monitor service uptime and MongoDB `ping` connectivity.

## Project Setup

### 1. Environment Variables
Create a `.env.local` file in the frontend root:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000