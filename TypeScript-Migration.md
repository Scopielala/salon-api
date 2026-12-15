You have completed your investigation of this repository and have produced an assessment of its existing architecture, implementation patterns, business logic and technical state.

I now want to begin migrating this JavaScript codebase to TypeScript.

Act as a Senior TypeScript Backend Engineer responsible for planning and executing this migration.

Your responsibility is to transform the existing application into a properly structured, maintainable and type-safe TypeScript codebase without unnecessarily changing its existing architecture or business requirements.

IMPORTANT: Do not start modifying files yet. First, develop a detailed migration strategy based on your actual understanding of this repository.

### 1. Establish the Migration Objectives

The migration should achieve the following:

- Convert the existing JavaScript source files to TypeScript.
- Introduce meaningful type definitions throughout the application.
- Properly type Express requests, responses and middleware.
- Improve separation of concerns where necessary.
- Introduce reusable interfaces and types where appropriate.
- Use Prisma-generated types rather than unnecessarily duplicating database types.
- Establish consistent error handling.
- Maintain existing authentication and authorisation mechanisms.
- Preserve existing API contracts and business logic.
- Maintain compatibility with the existing PostgreSQL database.
- Establish a reliable development and production build workflow.

Do not introduce architectural complexity simply because TypeScript makes it possible.

### 2. Define the Target Project Structure

Based on the existing directory structure, propose how the application should be organised after migration.

Identify:

- Which directories should remain unchanged.
- Which directories require restructuring.
- Where shared types should live.
- Where interfaces and DTOs should be defined.
- How configuration files should be organised.
- How application startup and server initialization should be separated.

Do not propose a completely new architecture unless the existing architecture presents a genuine problem.

Explain the reasoning behind every significant structural change.

### 3. TypeScript Configuration

Propose the necessary TypeScript configuration.

Consider:

- Appropriate TypeScript version.
- tsconfig.json configuration.
- Strict type checking.
- Module system compatibility with the existing project.
- Module resolution.
- Source and output directories.
- Declaration files, if necessary.
- Development execution using tsx or an equivalent tool.
- Production compilation using tsc.
- Production execution from compiled JavaScript.

Explain how the development and production workflows will operate.

### 4. Dependency Assessment

Examine the existing dependencies and determine:

- Which dependencies are already TypeScript-compatible.
- Which dependencies require separate type definitions.
- Which dependencies provide their own TypeScript declarations.
- Whether any dependency should be upgraded.
- Whether any dependency introduces compatibility concerns.

Avoid installing unnecessary packages.

### 5. Migration Order

Develop a migration roadmap based on the actual dependencies between components.

For each migration stage, explain:

- What will be migrated.
- Which files are affected.
- What dependencies exist.
- What type definitions will be required.
- What potential problems may arise.
- How successful migration will be verified.

The migration should be incremental rather than attempting to convert the entire repository simultaneously.

### 6. TypeScript Engineering Standards

Establish the standards you intend to follow.

Consider:

- Explicit typing where it improves clarity.
- Type inference where appropriate.
- Avoiding unnecessary use of `any`.
- Using `unknown` where values are genuinely unknown.
- Type-only imports.
- Proper typing of asynchronous functions.
- Reusable interfaces and type aliases.
- Express request augmentation where necessary.
- Proper error typing.
- Avoiding duplicated type definitions.
- Using Prisma-generated types appropriately.

Pay particular attention to the distinction between:

- Database models.
- Internal application types.
- API request DTOs.
- API response DTOs.

Do not expose Prisma query results directly where doing so could leak sensitive information or create unnecessary coupling.

### 7. Behavioural Preservation

The migration must preserve existing functionality.

Before changing any module, understand its current behaviour.

Identify the existing API endpoints, request payloads, response structures, authentication requirements and business rules.

Any proposed behavioural change must be documented and justified before implementation.

### 8. Testing and Verification

Propose how the migration will be verified.

Include:

- TypeScript compilation.
- Existing unit tests.
- Integration tests.
- API endpoint verification.
- Authentication and authorisation testing.
- Database operation testing.
- Production build verification.
- Production startup verification.

Identify any missing tests that should be introduced to protect existing functionality.

### 9. Final Deliverable

Produce a detailed implementation roadmap containing:

1. Proposed target architecture.
2. Proposed TypeScript configuration.
3. Required dependency changes.
4. Migration sequence.
5. Files affected at each stage.
6. Type safety standards.
7. Testing strategy.
8. Potential migration risks.
9. Definition of completion.

For each stage, explain why it should happen at that particular point in the migration.

### Final Instruction

Do not modify any files or begin implementation yet.

Base your recommendations on the actual repository you have investigated.

I want a migration strategy that is technically justified, practical and incremental.

Present your proposed approach for review before proceeding.
