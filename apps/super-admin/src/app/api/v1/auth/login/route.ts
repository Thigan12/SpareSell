import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  checkLockout,
  createSessionToken,
  findAdminByEmail,
  getAdminSessionCookieOptions,
  recordFailedLogin,
  resetLockout,
  verifyAdminCredentials,
} from '@/server/auth/session';
import { auditService } from '@/server/services/audit-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body ?? {};

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json(
        { error: 'Valid email address is required.' },
        { status: 400 }
      );
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const clientIp =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      request.headers.get('x-real-ip') ??
      '127.0.0.1';

    // Check account / IP lockout
    const lockout = checkLockout(cleanEmail);
    if (lockout.isLocked) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Account temporarily locked for security. Please try again in ${lockout.remainingSec} seconds.`,
          retryAfterSec: lockout.remainingSec,
        },
        { status: 429 }
      );
    }

    const admin = findAdminByEmail(cleanEmail);
    if (!admin) {
      const fail = recordFailedLogin(cleanEmail);
      if (fail.isLocked) {
        return NextResponse.json(
          {
            error: 'Account locked due to 5 consecutive failed attempts. Try again in 15 minutes.',
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { error: 'Invalid administrative email or password.' },
        { status: 401 }
      );
    }

    if (admin.status === 'SUSPENDED') {
      return NextResponse.json(
        { error: 'Administrative account has been suspended by the platform director.' },
        { status: 403 }
      );
    }

    const isValidPassword = verifyAdminCredentials(password, admin);
    if (!isValidPassword) {
      const fail = recordFailedLogin(cleanEmail);
      if (fail.isLocked) {
        auditService.recordLog({
          actor: {
            userId: admin.id,
            name: admin.name,
            email: admin.email,
            role: admin.role,
          },
          action: 'AUTH_LOCKOUT',
          entityType: 'USER',
          entityId: admin.id,
          summary: `Super Admin account locked after 5 failed password attempts from IP ${clientIp}`,
          ipAddress: clientIp,
        });

        return NextResponse.json(
          {
            error: 'Account locked due to 5 consecutive failed attempts. Try again in 15 minutes.',
          },
          { status: 429 }
        );
      }

      return NextResponse.json(
        {
          error: 'Invalid administrative email or password.',
          attemptsRemaining: fail.attemptsLeft,
        },
        { status: 401 }
      );
    }

    // Success: Reset lockout counter
    resetLockout(cleanEmail);

    const token = createSessionToken({
      userId: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    });

    // Record audit log
    auditService.recordLog({
      actor: {
        userId: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
      action: 'AUTH_LOGIN',
      entityType: 'USER',
      entityId: admin.id,
      summary: `Administrative sign-in successful (${admin.role}) from IP ${clientIp}`,
      ipAddress: clientIp,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        avatarUrl: admin.avatarUrl,
      },
    });

    // Set secure HTTP-only cookie
    const isHttps =
      request.headers.get('x-forwarded-proto') === 'https' ||
      request.nextUrl.protocol === 'https:';

    response.cookies.set({
      ...getAdminSessionCookieOptions(isHttps),
      value: token,
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
