// Purpose: Adds authenticated staff and client claims to Express Request typing. Connects middleware identity validation to typed controllers.
import type {
  AuthenticatedClientClaims,
  AuthenticatedStaffClaims,
} from './auth.js';

declare global {
  namespace Express {
    interface Request {
      staff?: AuthenticatedStaffClaims;
      client?: AuthenticatedClientClaims;
    }
  }
}

export {};
