# How I Migrated the Salon API from JavaScript to TypeScript

## Introduction

I migrated the Salon API from handwritten JavaScript to TypeScript in stages. My goal was to improve type safety and establish a dependable build without changing the application’s architecture, API behavior, authentication rules, or PostgreSQL schema. I kept the existing Express layers—routes, controllers, services, repositories, middleware, configuration, and utilities—and converted them in dependency order.

I treated this as a behavior-preserving engineering change. Before replacing a module, I reviewed how it interacted with the surrounding layers and used the existing implementation as the source of truth for its behavior. Where a conversion revealed a discrepancy, I checked the established behavior and documented the resolution. For example, I restored the `/health` response to its original `{ status, barbers }` shape instead of retaining an extra field introduced during an earlier TypeScript edit.

## Establishing a reliable build

I began by setting up a compilation path that could support an incremental migration. The project uses ECMAScript modules (`"type": "module"`), so I retained TypeScript’s `NodeNext` module mode and the existing `.js` import specifiers. TypeScript resolves those specifiers to TypeScript source during compilation and emits JavaScript that Node can run.

The compiler configuration uses strict checking, `src` as the source root, `dist` as the output directory, and `noEmitOnError` to prevent a build from silently producing output when type errors exist. During the transition, I enabled JavaScript inclusion with `allowJs` while keeping `checkJs` off. That let the build accept a mixed codebase as I converted modules one group at a time. I also kept the root-level Prisma CLI configuration in its own TypeScript project because it sits outside the application’s `src` directory.

I wired the project scripts around three distinct tasks: `tsx watch src/server.ts` for development, `tsc` for production compilation, and `node dist/server.js` for production execution. The build also copies the generated Prisma client and its runtime assets into `dist`. I needed that copy step because TypeScript compilation alone did not include all the files required to load the generated client at runtime.

I did not need to replace the existing libraries or add a new runtime framework. The project already had TypeScript, `tsx`, Prisma’s generated types, and declaration packages for Express, JWT, bcrypt, and Node. I kept those dependencies and avoided unrelated upgrades.

## Converting the application in dependency order

I followed the application’s existing dependency direction: shared request and error handling first, then persistence, business logic, HTTP handling, routing, and finally the remaining utilities and scripts. After replacing each JavaScript module, I checked the TypeScript build and the behavior relevant to that layer before removing the original file.

### 1. Shared errors, authentication, and request types

I established the shared types needed by modules across the application. I added authentication claim types for staff and clients and augmented Express’s `Request` type with the corresponding authenticated properties. This kept the two identity types distinct and matched the existing middleware behavior.

I converted the async handler wrapper, JWT utilities, and authentication and role middleware. I treated verified token data as untrusted until its shape and token type were checked, and used explicit error handling rather than assuming caught values were `Error` instances. The middleware tests covered missing, expired, and wrong-type tokens, valid staff and client claims, and role denial.

### 2. Prisma configuration and repositories

Next, I converted the Prisma configuration and repositories for appointments, barbers, clients, refresh sessions, services, service records, and staff. I used Prisma-generated model and query types instead of creating duplicate database model definitions. I preserved repository query structure, relation includes, and ordering.

Appointment completion needed particular care: the existing code uses a conditional status update to guard against races and a transaction to create service records. I retained that behavior and added repository tests that verify the conditional update and transaction boundary using controlled Prisma fakes. I also verified that the compiled Prisma configuration could load the generated client after adding the required build asset-copy step.

### 3. Business services

I migrated the barber, service, staff, client, authentication, refresh-token, service-record, and appointment services. I kept input types at the service boundaries and used repository return types where possible. This separates user-provided values from database records without maintaining a second hand-written copy of the Prisma schema.

I preserved the existing validation and business rules, including phone-based client login, password handling and staff response sanitization, refresh-token rotation and replay behavior, appointment booking snapshots, completion eligibility, and price adjustments. For monetary calculations, I retained Prisma Decimal arithmetic rather than introducing floating-point calculations. I also added a shared Prisma error-code guard so services could safely translate known database errors.

Focused service tests used repository-shaped fakes to check inputs, results, validation, and error translation. These tests made it possible to verify business behavior without requiring database writes for every service case.

### 4. Controllers

I converted the resource, authentication, and appointment controllers using Express request and response types. I typed route parameters and request bodies at the HTTP boundary, reused service input types where appropriate, and made the async wrapper generic so it would preserve handler types.

I kept existing status codes and response forwarding. I also verified important boundary behavior such as passing the authenticated client identity into appointment creation and not returning a staff password hash. Controller tests covered representative success responses and error forwarding.

### 5. Routes and dependency composition

I migrated the resource routers, versioned router, and dependency container without adding a new architectural layer. The same container still wires repositories to services and services to controllers. I preserved route paths, middleware order, and the existing distinction between public, staff-protected, admin-only, and client-protected operations.

HTTP route tests exercised the migrated router and authentication middleware with test controllers and signed tokens. They checked public login access, staff route protection, admin-only staff access, and client-protected profile and appointment routes.

### 6. Utilities, CLI, and final verification

I converted the phone-number normalizer and initial-admin CLI script. The normalizer accepts `unknown` at its input boundary and returns `null` when a value is not a valid string phone number; valid numbers retain E.164 formatting. The CLI uses Prisma’s generated types. I typechecked it but did not run it against the configured database because it creates or updates an administrator record.

I left generated Prisma JavaScript as generated code rather than trying to convert it by hand. The build copies it with its required assets. Once handwritten application modules had TypeScript replacements, I confirmed that no handwritten `.js` files remained under `src` outside the generated client.

## How I checked the migration

Compilation alone would not show whether an API or business rule had changed, so I used several kinds of checks:

- I ran the application and Prisma configuration typechecks and built the production output.
- I added and ran tests for errors, authentication middleware, repositories, services, controllers, routes, and utilities.
- I dispatched all 30 currently declared versioned HTTP method and path combinations through the migrated router using the expected public or authenticated credentials.
- I ran read-only database-backed checks for `/health` and protected list endpoints, including a check that staff responses omit `passwordHash`.
- I started the compiled production server and confirmed that `GET /health` returned HTTP 200 with the expected response fields.
- I checked the source inventory for remaining handwritten JavaScript and ran `git diff --check`.

The final migration report recorded 37 passing tests, a passing typecheck and production build, successful production startup, and successful read-only database checks. No database schema or migration was changed.

## What I learned and what remains

The most useful lesson was to migrate along real dependency boundaries rather than converting files in arbitrary batches. Shared request types and error handling made later layers easier to type. Repositories then established typed persistence contracts for services, and those contracts flowed into controllers and routes. Keeping each conversion small made behavior changes easier to identify and review.

I also learned that a successful TypeScript build is only one part of a migration. Runtime details matter: Node’s module behavior, emitted import paths, and generated Prisma assets all have to work in the production output. Likewise, request DTOs and Prisma types serve different purposes. I used types at application boundaries while relying on Prisma’s generated types for persistence, and kept response safety in view where database results could include sensitive fields.

The migration verification did not include real PostgreSQL write and rollback integration tests. Repository and transaction behavior were checked with controlled fakes, while database-backed checks were read-only. I also did not execute the initial-admin script because it changes database state. Those are explicit limits of the verification, not claims that write paths were exercised against PostgreSQL.

## Conclusion

I completed the handwritten application migration incrementally while retaining the existing layered structure and PostgreSQL schema. The resulting codebase uses strict TypeScript checking, Prisma-generated persistence types, typed Express authentication context, and a repeatable development and production workflow. I verified the compiled application with unit, route, authentication, and read-only database checks, while recording the remaining gap in real database write and rollback coverage.
