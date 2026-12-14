# FamilyTree System Architecture

This is a code-grounded view of the current application. It follows the local Next.js application, its API routes, authentication, Prisma, and MySQL. It does not represent deployment infrastructure or external email/SMS providers.

## System diagram

\`\`\`mermaid
flowchart LR
  member["Family member / browser"]
  responder["Emergency responder / browser"]

  subgraph next["Next.js application"]
    pages["src/app/[locale]/ pages, layouts, route composition"]
    featureUI["src/features/* feature UI and client state"]
    api["src/app/api/* route handlers"]
    authRoute["/api/auth/[...all]"]
    authConfig["Better Auth configuration\nsrc/features/auth/server/auth.js"]
    protection["protectedJson session check\nsrc/lib/protectedApi.js"]
    spaces["active family spaces\nsrc/lib/activeSpaces.js"]
    operations["Feature operations\nAPI handlers and feature server modules"]
    prisma["Prisma client\nsrc/lib/prisma.js"]
    publicBridge["Public bridge route\n/api/emergency-bridge/public/[token]"]
  end

  schema["prisma/schema.prisma\nmodels, keys, relations"]
  mysql[("MySQL database")]
  locales["src/i18n + messages/en.json + messages/bn.json"]
  mocks["src/mocks and feature preview data\nfictional development data"]

  member --> pages
  pages --> featureUI
  featureUI -->|"feature requests"| api
  featureUI -->|"signup / login"| authRoute
  api --> protection
  protection -->|"session identity"| authConfig
  protection --> spaces
  api --> operations
  spaces --> operations
  authRoute --> authConfig
  authConfig --> prisma
  operations --> prisma
  prisma --> mysql
  schema -. "Prisma Client generation" .-> prisma
  locales --> pages
  mocks -. "preview only" .-> featureUI
  responder --> publicBridge
  publicBridge --> prisma
\`\`\`

## Request lifecycle

1. A user opens a localized page. Dedicated routes live under **src/app/[locale]/**; the shared feature dispatcher is **src/app/[locale]/(application)/[module]/page.js**.
2. A feature component in **src/features/** loads or changes data through an API route under **src/app/api/**.
3. Protected API routes use the current Better Auth session. **src/lib/protectedApi.js** resolves the user, and **src/lib/activeSpaces.js** finds the user's active family spaces where needed.
4. The route handler or feature server operation checks the requested resource and performs the database operation with the Prisma client.
5. Prisma uses the MySQL schema defined in **prisma/schema.prisma** and returns data to the feature UI.

Authentication requests use **src/app/api/auth/[...all]/route.js** and the configuration in **src/features/auth/server/auth.js**. The application currently uses password login; email OTP is temporarily disabled and password recovery is unavailable.

The Emergency Bridge public-token endpoint is intentionally separate from the authenticated API flow. It reads the card's public-safe fields and records scan logs. SMS and phone-call delivery are not configured.

## Main code areas

| Path | Responsibility |
|---|---|
| **src/app/** | Localized pages, layouts, route metadata, and feature composition |
| **src/app/api/** | Authentication, profile, family, social, event, messaging, emergency, care, and settings endpoints |
| **src/features/** | Feature UI, client state, domain rules, validation, and feature-owned server operations |
| **src/lib/** | Prisma client and cross-feature request/access helpers |
| **src/components/layout/** | Application shell and navigation |
| **src/components/shared/** | Reusable cross-feature UI and providers |
| **src/components/ui/** | Domain-independent UI primitives |
| **src/config/navigation.js** | Application and mobile navigation |
| **src/i18n/** and **messages/** | English/Bengali routes and translations |
| **src/mocks/** | Fictional development/preview data; not the source of database persistence or authorization |
| **prisma/schema.prisma** | MySQL models, constraints, and relationships |
| **prisma/migrations/** | Database migration history |

## Feature ownership

The main feature folders are **family-tree**, **family-management**, **events**, **social-feed**, **friends**, **messaging**, **emergency**, **emergency-bridge**, **family-care**, and **profile**. The dashboard aggregates family data; authentication, settings, and notifications support the application.

Some shared UI routes are dispatched through the **[module]** route rather than a separate page file for every feature. For example, **/events**, **/friends**, **/messages**, **/emergency**, **/emergency-bridge**, **/family-care**, and **/profile** are composed there.

## Related diagram

See [Database ERD](DATABASE_ERD.md) for the schema relationships, grouped by domain. Regenerate it after schema changes with **node scripts/generate-erd-doc.mjs**.
