# FamilyTree overview

FamilyTree is a bilingual (English and Bengali) Next.js application for family trees, communication, events, care, memorials, and emergency assistance. The current repository includes Better Auth, Prisma, MySQL API routes, and fictional development previews. A screen existing in development does not mean its entire workflow is persisted or ready for public use.

## Product scope

The eight business modules are Interactive Family Tree; Family Social & Communication (including Emergency Feed); Event Management; AfterLife Death Vault & Digital Legacy; Family Management; Family Health & Care Management; Digital Memorial; and Emergency Bridge. Authentication, Dashboard, Profile, Settings, Notifications, Landing Page, Localization, and Design System support them.

Family Tree, social, events, emergency coordination, care, and Emergency Bridge have some database-backed API paths. Family Management has server APIs while much of its current workspace UI remains a local demo. Death Vault, beneficiary access, and memorial remain local previews. Consult [BACKEND.md](BACKEND.md) for the current connection status of individual flows.

## Where to read next

| Need | Document |
|---|---|
| Modules, dependencies, request flow | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Schema and ERD | [DATABASE.md](DATABASE.md) |
| API connection status and limitations | [BACKEND.md](BACKEND.md) |
| UI, themes, and English/Bengali text | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) |
| Checks and migrations | [TESTING.md](TESTING.md) |
| Local setup and contribution workflow | [DEVELOPMENT.md](DEVELOPMENT.md) |

The [archive](archive/README.md) preserves dated reports and earlier inspections. The current source code and Prisma schema take precedence when an archived statement disagrees with them.
