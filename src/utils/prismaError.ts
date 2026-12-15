// Purpose: Safely narrows Prisma errors by code. Shared by services that translate persistence failures into API errors.
export function hasPrismaErrorCode(
  error: unknown,
  code: string
): error is { code: string } {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === code;
}
