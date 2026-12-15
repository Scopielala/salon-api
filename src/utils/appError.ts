// Purpose: Defines operational errors with HTTP status codes. Connects expected service failures to centralized Express error handling.
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);

    this.statusCode = statusCode;
    this.isOperational = true;

    this.name = this.constructor.name;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}