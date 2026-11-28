import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { findAdminById } from '@/server/auth/session';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const staff = findAdminById(auth.user.userId);
  if (!staff) {
    return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
  }

  return NextResponse.json({
    user: staff,
  });
}
