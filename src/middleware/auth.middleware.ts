// Purpose: Verifies staff and client JWTs and checks staff roles. Protects routes and attaches validated identity claims to Express requests.
import type { RequestHandler } from 'express';
import type { JwtPayload } from 'jsonwebtoken';
import type {
  AuthenticatedClientClaims,
  AuthenticatedStaffClaims,
} from '../types/auth.js';
import { AppError } from '../utils/appError.js';
import { verifyToken } from '../utils/jwt.js';

function isStaffClaims(
  decoded: string | JwtPayload
): decoded is AuthenticatedStaffClaims {
  return typeof decoded === 'object'
    && decoded !== null
    && decoded.type === 'staff'
    && Number.isInteger(decoded.id)
    && typeof decoded.role === 'string';
}

function isClientClaims(
  decoded: string | JwtPayload
): decoded is AuthenticatedClientClaims {
  return typeof decoded === 'object'
    && decoded !== null
    && decoded.type === 'client'
    && Number.isInteger(decoded.id);
}

export const requireStaffAuth: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('Authentication required', 401));
  }

  const token = header.split(' ')[1] ?? '';

  try {
    const decoded = verifyToken(token, process.env.JWT_STAFF_SECRET);
    if (!isStaffClaims(decoded)) {
      return next(new AppError('Invalid token type for this route', 401));
    }
    req.staff = decoded;
    next();
  } catch {
    next(new AppError('Invalid or expired token', 401));
  }
};

export const requireClientAuth: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('Authentication required', 401));
  }

  const token = header.split(' ')[1] ?? '';

  try {
    const decoded = verifyToken(token, process.env.JWT_CLIENT_SECRET);
    if (!isClientClaims(decoded)) {
      return next(new AppError('Invalid token type for this route', 401));
    }
    req.client = decoded;
    next();
  } catch {
    next(new AppError('Invalid or expired token', 401));
  }
};

export function requireRole(...allowedRoles: string[]): RequestHandler {
  return (req, res, next) => {
    if (!req.staff) {
      return next(new AppError('Not authenticated', 401));
    }
    if (!allowedRoles.includes(req.staff.role)) {
      return next(new AppError('Not authorized for this action', 403));
    }
    next();
  };
}
