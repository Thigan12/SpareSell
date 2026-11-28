import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  verifySessionToken,
} from './session';
import type { SuperAdminRole, SuperAdminSessionUser } from '@sparesell/shared';

export interface AuthenticatedAdminRequestResult {
  user: SuperAdminSessionUser;
}

export function authenticateAdminApi(
  request: NextRequest,
  allowedRoles?: SuperAdminRole[]
): { user: SuperAdminSessionUser } | { errorResponse: NextResponse } {
  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Unauthorized: Admin session required' },
        { status: 401 }
      ),
    };
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Unauthorized: Invalid or expired admin session token' },
        { status: 401 }
      ),
    };
  }

  const user: SuperAdminSessionUser = {
    userId: payload.userId,
    name: payload.name,
    email: payload.email,
    role: payload.role,
  };

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return {
      errorResponse: NextResponse.json(
        {
          error: `Forbidden: Role '${user.role}' is not authorized to perform this action.`,
          requiredRoles: allowedRoles,
        },
        { status: 403 }
      ),
    };
  }

  return { user };
}
