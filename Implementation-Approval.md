I have reviewed your proposed JavaScript-to-TypeScript migration plan and approve the proposed approach.

You are now authorised to begin implementing the migration.

Act as a Senior Backend Engineer responsible for executing this migration while maintaining the existing application's functionality, reliability and architectural integrity.

### 1. Migration Approach

Follow the approved migration roadmap and migrate the codebase sequentially.

The migration order must respect the dependency relationships between modules.

Start with foundational components that other modules depend on before moving to higher-level components.

Do not migrate the entire codebase in one operation.

Treat each migration phase as an independent implementation milestone.

### 2. Testing Requirements

Testing is a mandatory part of every migration phase.

After migrating each module:

1. Run the TypeScript compiler to identify type errors.
2. Run relevant existing tests.
3. Write new tests where existing coverage is insufficient.
4. Test the module's expected functionality.
5. Test its interaction with dependent modules.
6. Check for regressions in previously migrated functionality.
7. Fix all issues introduced by the migration before proceeding.

Do not consider a module complete simply because it compiles successfully.

### 3. Test Coverage Expectations

Where applicable, introduce:

**Unit Tests**

- Test individual functions and business logic.
- Test validation rules.
- Test error handling.
- Test edge cases.

**Integration Tests**

- Test interactions between controllers, services and database operations.
- Test middleware integration.
- Test authentication and authorisation flows.
- Test expected API responses.

**Regression Tests**

- Verify that existing functionality continues to behave as expected.
- Ensure previously working endpoints are not broken by subsequent migrations.

Preserve existing tests and update them only when necessary to reflect legitimate implementation changes.

Do not modify tests simply to make failing implementations pass.

### 4. Behavioural Preservation

The existing JavaScript application is the behavioural reference for this migration.

Preserve:

- Existing API endpoints.
- Request and response structures.
- Authentication and authorisation behaviour.
- Database relationships and constraints.
- Business rules.
- Validation behaviour.
- Error responses.
- Existing application functionality.

Do not introduce breaking changes or modify business requirements without my approval.

### 5. TypeScript Engineering Standards

Maintain the approved TypeScript configuration and engineering standards.

In particular:

- Avoid unnecessary use of `any`.
- Use `unknown` where appropriate.
- Use Prisma-generated types where applicable.
- Avoid duplicating database model definitions.
- Separate API DTOs from database models.
- Use type-only imports where necessary.
- Maintain proper Express typings.
- Preserve Node.js ESM compatibility.
- Avoid unnecessary abstractions and overengineering.

### 6. Migration Milestone Reporting

After completing each migration phase, create a new file named Migration-Report.md, and continually update the file by providing a report containing:

**A. Implementation**

- Module migrated.
- Files created.
- Files modified.
- Important implementation decisions.

**B. Testing**

- Tests executed.
- New tests introduced.
- Test results.
- TypeScript compilation results.

**C. Integration**

- Dependencies verified.
- Previously migrated modules tested.
- Any regressions discovered.

**D. Outstanding Issues**

- Unresolved errors.
- Technical concerns.
- Known limitations.

**E. Migration Status**
Clearly classify the phase as:

- Completed
- Blocked
- Incomplete

### 7. Migration Gates

Do not proceed to the next major migration phase until:

- The current module has been migrated.
- TypeScript compilation passes for the relevant scope.
- Relevant tests pass.
- Integration with dependent modules is verified.
- No unresolved migration-related errors remain.

If you encounter a problem that cannot be resolved without changing the approved architecture or business logic, stop and explain the issue before proceeding.

### 8. Final Verification

After completing all migration phases:

- Run the complete TypeScript compilation.
- Run the entire test suite.
- Run integration tests.
- Verify all API endpoints.
- Verify authentication and authorisation.
- Verify Prisma operations.
- Verify the production build.
- Verify production startup.
- Check for unintended JavaScript files remaining in the source directory.
- Review the final Git diff for unintended changes.

Do not claim that functionality has been verified unless the corresponding tests or checks have actually been executed.

### 9. Important Working Instructions

- Work on the designated TypeScript migration branch.
- Do not overwrite the original JavaScript implementation.
- Do not delete original files until their TypeScript replacements have been verified.
- Keep changes focused on the current migration phase.
- Avoid unrelated refactoring.
- Do not silently skip failing tests.
- Do not suppress TypeScript errors merely to achieve a successful build.

You have permission to implement the approved migration plan.

Begin with the first migration phase and proceed sequentially, respecting all testing and verification requirements.

Your priority is correctness, maintainability, type safety and preservation of existing functionality.
