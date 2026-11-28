import { NextRequest } from 'next/server';
import { getSessionCookieOptions } from '@/server/auth/session';
import { noStoreJson } from '@/server/auth/api-auth';

export async function POST(request: NextRequest) {
  const isHttps =
    request.nextUrl.protocol === 'https:' ||
    request.headers.get('x-forwarded-proto') === 'https';
  const response = noStoreJson({ success: true }, 200);
  response.cookies.set({
    ...getSessionCookieOptions(isHttps, 0),
    value: '',
  });
  return response;
}
