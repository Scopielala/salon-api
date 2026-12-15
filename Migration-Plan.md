# TypeScript migration plan

## Objectives and guiding approach

The project already has a TypeScript entry point and error class, but most application modules remain JavaScript. The first TypeScript check currently fails: `prisma7.config.ts` supplies a possibly undefined database URL under `exactOptionalPropertyTypes`, and the imports from JavaScript modules in `src/app.ts` lack declarations.

Migrate the existing layered application incrementally. Keep the Express, controller, service, repository, and Prisma boundaries. Treat the migration as a type-safety and build-workflow change; preserve API behavior, authorization, database schema, and response shapes. Any behavior change discovered during conversion should be recorded and reviewed separately.

## 1. Target structure

Keep the current directory layout:

- `src/routes`, `src/controllers`, `src/services`, `src/repositories`, `src/middleware`, `src/config`, and `src/utils` already reflect the application’s responsibilities.
- Keep `src/server.ts` as the process entry point and `src/app.ts` as the Express application setup.
- Keep `prisma/schema.prisma` and migration files in place. The migration should not change database models or migrations.
- Keep `src/generated/prisma` generated and ignored; do not hand-edit generated code.

Add a small shared type area under `src/types` for types used across layers, including Express request augmentation and authentication claims. Keep feature-specific input types close to their feature rather than creating a large generic types directory.

Introduce request DTOs where they clarify the API boundary, such as login payloads, client identification, service-record updates, and appointment creation/completion. Response DTOs should be added where they help preserve the current response contract or prevent sensitive data from escaping. They do not require a wholesale response-mapping rewrite in the first pass: document which endpoints currently return Prisma results directly, then introduce mapping only where needed to protect data or stabilize a contract.

No broad restructure is needed. The meaningful structural separation is already present between application creation and server listening, and should be retained.

## 2. TypeScript configuration and build workflow

The existing `tsconfig.json` uses `module: "nodenext"`, strict checking, `verbatimModuleSyntax`, and `exactOptionalPropertyTypes`. Keep Node’s ESM behavior consistent with `package.json` (`"type": "module"`) and the source imports that use `.js` extensions. Under NodeNext, TypeScript can resolve those `.js` specifiers to `.ts` source and emit compatible JavaScript paths.

For the transition, configure TypeScript to include JavaScript source and type-check TypeScript first. A practical first phase is `allowJs: true` with `checkJs: false`; this lets TypeScript compile the mixed codebase while files are being converted. As modules are converted, add explicit types and enable JavaScript checking only if it produces useful results without overwhelming the migration. Remove JavaScript inclusion once all application source has been migrated.

Set explicit source and output directories: `src` as `rootDir`, `dist` as `outDir`, and enable `noEmitOnError`. Keep source maps if useful for production debugging. Declaration output is not needed for this private backend unless the project decides to publish reusable types.

Use separate TypeScript project configurations or otherwise separate source compilation from Prisma configuration checking. `prisma7.config.ts` lives at the repository root, outside `src`, and currently triggers a type error due to an optional `DATABASE_URL`. Decide whether to type-check that file in a separate config, and resolve its type safely without changing runtime behavior.

The desired scripts are:

- **Development:** continue using `tsx watch src/server.ts`.
- **Typecheck:** compile with `tsc --noEmit`.
- **Build:** compile source to `dist`.
- **Production:** run the emitted `dist/server.js`.

There is currently no build script, and `npm start` points to a `dist/server.js` that is absent. This workflow gap should be addressed early, so there is a repeatable production build before the full conversion finishes.

## 3. Dependency assessment

The current manifest already has `typescript`, `tsx`, and `nodemon`. `tsx` is the relevant development runner; there is no need to introduce another one. The manifest also includes `@types/express`, `@types/jsonwebtoken`, `@types/bcrypt`, and `@types/node`.

Prisma’s generated client supplies types for models and queries. Use those generated types and Prisma input/select types where appropriate instead of recreating database row shapes.

The Express and JWT dependencies currently use separate `@types` packages. Keep the installed types during the migration and verify compatibility with the actual package versions before considering changes. Review whether `@types/bcrypt` is redundant with the installed bcrypt version, but do not remove it unless the installed package provides the needed declarations and compilation remains clean without it.

`dotenv`, the Prisma PostgreSQL adapter, `jsonwebtoken`, `bcrypt`, and phone-number parsing are all existing runtime dependencies; the migration does not itself require replacing them. Avoid dependency upgrades as part of the conversion unless a concrete type incompatibility blocks progress.

## 4. Migration sequence

Each stage should compile before proceeding. Preserve the current API and database contract at every stage.

| Stage | Scope and files | Main types and dependencies | Verification |
|---|---|---|---|
| **0. Record the baseline** | Capture current routes, auth requirements, request/response shapes, status codes, and key business rules. Review `API_DOCUMENTATION.md`, `salon-api.postman_collection.json`, routes, services, and schema together. | No source changes. Use the Prisma schema as the database authority and the running implementation as the behavior authority where docs are stale. | Confirm the baseline reflects current routes, not older README/TODO descriptions. |
| **1. Establish the build path** | Update `tsconfig.json` and `package.json`; address how `prisma7.config.ts` is type-checked. Keep `src/app.ts`, `src/server.ts`, and `src/utils/appError.ts` as the existing TS foothold. | NodeNext ESM, explicit `rootDir`/`outDir`, temporary mixed JS/TS support, no-emit typecheck, production build and start scripts. | Typecheck source; build to `dist`; verify emitted entry-point import paths. Do not yet claim production readiness until startup is verified against a configured database. |
| **2. Define shared request and error types** | Add Express augmentation under `src/types`; type `src/utils/appError.ts`, `src/utils/catchAsync.js`, `src/middleware/auth.middleware.js`, `src/utils/jwt.js`, and the error middleware in `src/app.ts`. | Request properties for staff/client claims; JWT verification result validation; typed async handlers and errors. | Typecheck middleware and error handling; verify unauthenticated, wrong-token-type, invalid-token, and role-denied paths retain existing statuses and messages. |
| **3. Convert configuration and repositories** | Convert `src/config/prisma.js` and all `src/repositories/*.js`, including the refresh-session repository. | Prisma-generated model and query types; repository return types inferred from Prisma where practical; avoid duplicating complete model interfaces. | Typecheck all repository calls and relation includes. Verify query behavior and transaction boundaries remain unchanged. |
| **4. Convert services by dependency order** | Convert leaf resource services first (`barber`, `service`, `staff`, `client`), then auth/refresh-token and service-record services, then `appointment.service.js`. | DTOs for each service’s inputs, narrow unions for appointment statuses where they reflect schema values, Prisma Decimal types, typed errors, and explicit async results where useful. | Typecheck after each service. Verify validation and error mapping; especially price/duration validation, phone normalization, token rotation/reuse, appointment snapshots, completion rules, and adjustment validation. |
| **5. Convert controllers** | Convert all files in `src/controllers`. | Express `Request`, `Response`, and `NextFunction` types; route parameter types; typed request bodies; response types only where they improve the contract. | Verify status codes and response bodies against the baseline for each resource. Confirm password hashes remain excluded from staff responses. |
| **6. Convert routes, composition, and startup** | Convert all files in `src/routes` including `routes/v1/index.js`, plus `src/container.js`, `src/server.ts`, and `src/app.ts` as needed. | Typed controller dependencies and route composition; no architectural rewrite of the current factory-based container. | Typecheck the complete application; verify route mounts and middleware order, including public client login, client-protected appointment routes, and staff-protected routes. |
| **7. Convert utilities and scripts; remove JS** | Convert remaining utilities and `src/scripts/createFirstAdmin.js`. Remove transitional JavaScript compiler support once no application `.js` files remain. | Typed CLI arguments, explicit handling for unknown errors, phone input typing, and correct Prisma client usage. | Search for remaining application `.js` files, run typecheck and production build, then verify development and production startup with a configured database. |

The order follows the existing dependency direction: repositories depend on Prisma; services depend on repositories; controllers depend on services; routes depend on controllers; and startup composes the system.

## 5. Type-safety standards

- Use inference for straightforward Prisma query results and simple local values; add explicit types at layer boundaries and for non-obvious behavior.
- Use `unknown` for caught errors and untrusted decoded tokens, then narrow them before accessing fields. Avoid broad `any`.
- Use type-only imports for interfaces and types under `verbatimModuleSyntax`.
- Keep request DTOs separate from Prisma models. A request body is user input, not a database row.
- Use Prisma-generated types for persistence inputs, selections, and model-derived values. Avoid manually maintaining a second copy of the schema’s model types.
- Treat JWT claims as untrusted until verified and narrowed. Do not assume the return type of `jwt.verify` has application-specific fields.
- Augment Express `Request` for authenticated `staff` and `client` claims. Keep those claims distinct because the middleware enforces separate token secrets and types.
- Do not tighten roles by casting database strings to a union without validation. `Staff.role` is a database `String`, although staff creation currently normalizes values to `admin` or `staff`.
- Preserve Prisma Decimal arithmetic for monetary calculations. Do not introduce floating-point calculations during typing.
- Keep response DTOs distinct from database models where response safety or API stability requires it. In particular, staff responses must not expose `passwordHash`.

## 6. Behavior baseline to preserve

The following routes and access rules are implemented in `src/routes/v1/index.js` and the resource routers:

- `POST /auth/staff/login`, `/auth/staff/refresh`, and `/auth/staff/logout` are public.
- `/barbers`, `/services`, and `/service-records` require staff authentication. Barber deletion also requires admin authorization. Service deletion currently does not have a route-level admin check.
- `/staff` requires staff authentication and the admin role.
- `/public/clients/login`, `/public/clients/refresh`, and `/public/clients/logout` are public. `/public/clients/profile` requires client authentication.
- `/appointments` requires staff authentication; listing, status updates, completion drafts, and completion are staff operations.
- `/public/appointments` requires client authentication; clients create and list their own appointments.

Important service rules include unique resource names; positive service prices and service-record amounts; service durations from 1 through 480 minutes; future appointment dates; active barbers for new bookings; price and duration snapshots at booking; staff-settable appointment statuses excluding `completed`; and completion only from `confirmed` or `in_progress`, with records created atomically.

The README and API documentation do not reflect this current scope. Updating those documents may be useful, but it is separate from the TypeScript conversion and should not be bundled in without approval.

## 7. Verification strategy

There is no configured test suite: the current `npm test` script is a placeholder. The migration should establish tests to protect behavior before or alongside module conversion, rather than treating successful compilation as sufficient.

Recommended verification:

1. **TypeScript compilation:** run the no-emit typecheck after every stage and the full production build after all source is converted.
2. **Unit tests:** cover service validation and business rules, particularly appointment creation, status changes, completion adjustments, refresh-token rotation, and phone normalization.
3. **Repository/database integration tests:** verify unique and foreign-key behavior, transaction rollback on appointment completion, and refresh-session rotation under concurrent requests.
4. **API tests:** verify endpoints, statuses, payloads, and response shapes against the baseline and route documentation.
5. **Authentication/authorization tests:** check missing, invalid, expired, wrong-type tokens, staff roles, and client ownership boundaries.
6. **Production verification:** build, then start the emitted server using the documented production command and a configured PostgreSQL database.

No tests should be added or run as part of this planning step. The verification work belongs to implementation after the plan is approved.

## 8. Risks and completion criteria

Main risks are latent behavior changes caused by stricter input types, JWT claim assumptions, Prisma relation inference, and incompatible module emission. Existing documentation is stale, so using it alone as the expected API contract would miss current authentication and appointment behavior. The current schema stores staff roles as arbitrary strings, and several handlers return Prisma query results directly; both should be handled carefully without changing stored data or response shape unintentionally.

The migration is complete when:

- All application JavaScript files are converted to TypeScript.
- Strict typechecking succeeds without broad `any` escapes.
- Prisma-generated types are used for database interactions.
- Authentication, authorization, API routes, payloads, response shapes, and business rules match the captured baseline.
- PostgreSQL schema and migration history remain compatible and unchanged.
- Development execution, production build, and production startup work through explicit scripts.
- Tests cover core service rules, database transactions, API behavior, and auth boundaries.
- Generated Prisma code remains generated and excluded from manual source changes.

This plan makes no file changes.
