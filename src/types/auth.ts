// Purpose: Defines validated staff and client JWT claim shapes. Shares identity types between authentication middleware and Express requests.
export interface AuthenticatedStaffClaims {
  id: number;
  role: string;
  type: 'staff';
}

export interface AuthenticatedClientClaims {
  id: number;
  type: 'client';
}
