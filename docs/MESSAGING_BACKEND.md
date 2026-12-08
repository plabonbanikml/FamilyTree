# Private family messaging

## Current flow

`/messages` uses the verified account session. A user can start a direct chat or create a named group with active members of a family space they belong to. Text messages persist in MySQL. The UI supports search, unread and group filters, message history, edit/delete of one's own messages, and per-user pin, mute and archive preferences. `/bn/messages` uses the same data with Bengali interface text. The old fictional preview is still available during development at `/messages?demo=1`.

The UI polls for updates while the tab is visible. Messages are text only; attachments, delivery receipts, push notifications and real-time sockets are not implemented. Groups have a fixed participant list after creation.

## Storage

The Prisma schema and `20261204000100_private_messaging` migration add:

- `ChatThread`: belongs to a `FamilySpace`, has a direct or group kind. A unique `directKey` prevents duplicate active direct chats within the same space.
- `ChatParticipant`: links an account to a thread, stores access state, read cursor, and pin/mute/archive preferences.
- `ChatMessage`: stores the sender, text and creation/edit/deletion times. Deletion hides the body in the conversation.
- `ChatSendBucket`: enforces a 30 messages per minute account limit.

Existing `User` and `FamilySpace` records remain the identity and access roots. An account's family membership must be `ACTIVE` for contacts, thread reads and writes. Thread access also requires an active participant record. Leaving a family or having access revoked closes the participant record in the same transaction; rejoining cannot reopen old chat history. A remaining participant can still read the old thread. Account deletion cascades the deleted account's sent messages and participant records.

When no other active participant remains, the thread becomes read-only. The server rejects sends and the composer explains why.

## Endpoints

All endpoints under `/api/messages` derive the account ID from the server session:

- `GET /contacts`: eligible family spaces and active contacts.
- `GET /threads`, `POST /threads`: inbox and creation of a direct/group thread.
- `GET /threads/:threadId?before=:messageId`: newest 50 messages and older-page cursor.
- `PATCH /threads/:threadId`: pin, mute or archive preference.
- `POST /threads/:threadId/read`: mark through a message ID as read.
- `POST /threads/:threadId/messages`: send text.
- `PATCH /threads/:threadId/messages/:messageId`, `DELETE /threads/:threadId/messages/:messageId`: sender-only edit and soft deletion.

The application preview route remains development gated. API routes require real authentication and server-side family and participant checks.

## Local setup and checks

Start XAMPP MySQL and set the existing database connection in `.env`. Apply pending migrations with `npm run db:deploy`, then run `npm run auth:verify`, `npm run lint` and `npm run build`. The browser test creates temporary accounts, exercises English/Bengali messaging and API permissions, then removes its test records. Never use `prisma migrate reset` against a database containing real data.
