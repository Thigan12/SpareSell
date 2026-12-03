import { validateBankSlipFile } from '@sparesell/shared';

export function hasExpectedFileSignature(bytes: Buffer, type: string): boolean {
  if (type === 'application/pdf') {
    return bytes.subarray(0, 5).toString() === '%PDF-';
  }
  if (type === 'image/png') {
    return bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  }
  if (type === 'image/jpeg') {
    return bytes.subarray(0, 3).toString('hex') === 'ffd8ff';
  }
  return (
    type === 'image/webp' &&
    bytes.subarray(0, 4).toString() === 'RIFF' &&
    bytes.subarray(8, 12).toString() === 'WEBP'
  );
}

export function isBankTransferConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SPARESELL_BANK_ACCOUNT_NUMBER &&
      process.env.NEXT_PUBLIC_SPARESELL_BANK_NAME &&
      process.env.NEXT_PUBLIC_SPARESELL_BANK_ACCOUNT_NAME
  );
}

export async function parseBankSlipUpload(
  file: File | undefined
): Promise<
  | { ok: true; bytes: Buffer; fileName: string; mimeType: string; size: number }
  | { ok: false; error: string }
> {
  if (!file || !validateBankSlipFile(file).ok || file.name.length > 255) {
    return { ok: false, error: 'Invalid bank slip' };
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!hasExpectedFileSignature(bytes, file.type)) {
    return { ok: false, error: 'Bank slip format does not match the file' };
  }
  return {
    ok: true,
    bytes,
    fileName: file.name,
    mimeType: file.type,
    size: file.size,
  };
}
