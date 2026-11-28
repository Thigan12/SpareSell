import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, getCurrentAdminSession } from '@/server/auth/session';
import { auditService } from '@/server/services/audit-service';

export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentAdminSession();
    const clientIp =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      request.headers.get('x-real-ip') ??
      '127.0.0.1';

    if (session) {
      auditService.recordLog({
        actor: session,
        action: 'AUTH_LOGOUT',
        entityType: 'USER',
        entityId: session.userId,
        summary: `Administrative staff signed out (${session.role}) from IP ${clientIp}`,
        ipAddress: clientIp,
      });
    }

    const response = NextResponse.json({ success: true, message: 'Logged out successfully' });
    response.cookies.delete(ADMIN_SESSION_COOKIE);
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
