# Backend and API status

The repository contains Better Auth, protected Next.js API routes, Prisma, and MySQL models. This is a source inspection of UI call sites and server handlers, not a live-runtime certification. Most protected API routes require a real Better Auth session and a relevant active family-space membership. `/demo` does not create that session.

## UI-connected API paths

| Area | UI-connected routes/actions | Current limit |
|---|---|---|
| Authentication | Better Auth email registration, sign-in, session, sign-out | Email recovery/reset unavailable |
| Dashboard and notifications | `GET /api/dashboard/overview`; notification list, mark-read, read-all | Reading a notification does not complete its underlying task |
| Family Tree | Family-space/tree reads, person quick-add and edit, relationship proposal and review, draft publish, person claim and review, and owner/admin GEDCOM import for database spaces | Database GEDCOM export uses the loaded tree on the client; merge, search, and branch APIs are not called by the current UI |
| Family Management | Owner invitation list/create/revoke and membership list in a database family space | Workspace create/join and membership review controls still use local preview state |
| Social feed and friends | Feed read/post/edit/delete/reactions/comments/share; friend list, request, accept, decline, remove | Some post payloads and visibility handling need reconciliation |
| Messaging and rooms | Thread/room lists, room create, message send, keepsake toggle | Full history, read sync, group creation, and some error handling are not connected |
| Events | List, create, edit call, delete, duplicate call | Edit/planning contracts need review; duplicate response does not match UI expectation |
| Emergency Feed | List, create, resolve/cancel | Other coordination controls can be local-only |
| Family Care | List, task/access/prescription writes, task update/cancel calls | Some permission and field mappings need review |
| Profile and settings | Own profile read/edit, image read/upload, account export | Most settings controls and member-profile UI are not API-connected |
| Emergency Bridge | Card read/update/token rotation, public card read, alert log | No outbound SMS/call/feed dispatch; card creation UI absent |

## Server endpoints awaiting UI integration

Family Management's space create/join, membership review, and ownership APIs are not yet called by the current workspace controls. Family Tree's merge, search, branch, and server-side GEDCOM export endpoints are not called by the current tree UI. Other unconnected paths include event wishes, message contacts/thread details/read and edit/delete actions, profile connections/member view, and account settings reads/writes. A route's existence is not evidence that a screen uses it.

Use `src/app/api/` and the owning feature's server code for exact contracts. The earlier route-by-route lists and user activity inspection remain in [archive](archive/README.md) as dated evidence; refresh this page when integration changes.
