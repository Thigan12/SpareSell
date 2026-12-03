import { prisma } from './client/index';

export interface SendTransactionalEmailInput {
  to: string;
  template:
    | 'EMAIL_VERIFY'
    | 'PASSWORD_RESET'
    | 'ORDER_CONFIRMATION'
    | 'PAYMENT_UPDATE'
    | 'DELIVERY_UPDATE'
    | 'SUPPORT_CREATED'
    | 'SUPPORT_REPLY';
  subject: string;
  html: string;
  text: string;
  entityId?: string;
}

export interface SendTransactionalEmailResult {
  ok: boolean;
  status: 'SENT' | 'FAILED' | 'SKIPPED';
  logId?: string;
  providerMessageId?: string;
  errorMessage?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function sendTransactionalEmail(
  input: SendTransactionalEmailInput
): Promise<SendTransactionalEmailResult> {
  const toEmail = input.to.trim().toLowerCase();
  if (!toEmail || !toEmail.includes('@')) {
    return { ok: false, status: 'SKIPPED', errorMessage: 'Invalid recipient email' };
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || 'SpareSell Sri Lanka <no-reply@sparesell.lk>';

  if (!apiKey) {
    try {
      const log = await prisma.transactionalEmailLog.create({
        data: {
          toEmail,
          template: input.template,
          subject: input.subject,
          status: 'SKIPPED',
          errorMessage: 'RESEND_API_KEY is not configured',
          entityId: input.entityId,
        },
      });
      return { ok: false, status: 'SKIPPED', logId: log.id };
    } catch {
      return { ok: false, status: 'SKIPPED' };
    }
  }

  let status: 'SENT' | 'FAILED' = 'FAILED';
  let providerMessageId: string | undefined;
  let errorMessage: string | undefined;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [toEmail],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
      signal: controller.signal,
    });
    const body = (await response.json().catch(() => null)) as {
      id?: string;
      message?: string;
      name?: string;
    } | null;

    if (response.ok && body?.id) {
      status = 'SENT';
      providerMessageId = body.id;
    } else {
      status = 'FAILED';
      errorMessage =
        body?.message || `Email provider returned HTTP ${response.status}`;
    }
  } catch (error) {
    status = 'FAILED';
    errorMessage =
      error instanceof Error ? error.message : 'Email delivery request failed';
  } finally {
    clearTimeout(timeout);
  }

  try {
    const log = await prisma.transactionalEmailLog.create({
      data: {
        toEmail,
        template: input.template,
        subject: input.subject,
        status,
        providerMessageId,
        errorMessage,
        entityId: input.entityId,
      },
    });
    return {
      ok: status === 'SENT',
      status,
      logId: log.id,
      providerMessageId,
      errorMessage,
    };
  } catch {
    return {
      ok: status === 'SENT',
      status,
      providerMessageId,
      errorMessage,
    };
  }
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
  <body style="font-family:Inter,Arial,sans-serif;background:#F4F7FC;padding:24px;color:#08264B;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #E5E7EB;border-radius:16px;overflow:hidden;">
      <div style="background:#08264B;color:#ffffff;padding:20px 24px;">
        <strong style="font-size:18px;letter-spacing:0.2px;">Spare<span style="color:#EF1717;">Sell</span> Sri Lanka</strong>
      </div>
      <div style="padding:24px;line-height:1.6;font-size:14px;">
        <h2 style="margin:0 0 12px 0;font-size:18px;color:#08264B;">${escapeHtml(title)}</h2>
        ${bodyHtml}
      </div>
      <div style="padding:16px 24px;background:#F9FAFB;border-top:1px solid #E5E7EB;font-size:12px;color:#6B7280;">
        SpareSell Sri Lanka &middot; Genuine Auto Parts Marketplace &middot; support@sparesell.lk
      </div>
    </div>
  </body>
</html>`;
}

export function emailVerificationEmail(fullName: string, verifyUrl: string) {
  const safeName = escapeHtml(fullName);
  const safeUrl = escapeHtml(verifyUrl);
  return {
    template: 'EMAIL_VERIFY' as const,
    subject: 'Verify your SpareSell email address',
    html: wrapEmailLayout(
      'Verify your email address',
      `<p>Hi ${safeName},</p>
       <p>Please confirm your email address to receive order updates, payment verifications, and password recovery links on SpareSell.</p>
       <p style="margin:20px 0;"><a href="${safeUrl}" style="display:inline-block;background:#08264B;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600;">Verify Email Address</a></p>
       <p style="font-size:12px;color:#6B7280;">This link expires in 24 hours. If you did not create an account, you can safely ignore this email.</p>`
    ),
    text: `Hi ${fullName},\n\nVerify your SpareSell email address using the link below (expires in 24 hours):\n${verifyUrl}\n`,
  };
}

export function passwordResetEmail(fullName: string, resetUrl: string) {
  const safeName = escapeHtml(fullName);
  const safeUrl = escapeHtml(resetUrl);
  return {
    template: 'PASSWORD_RESET' as const,
    subject: 'Reset your SpareSell password',
    html: wrapEmailLayout(
      'Reset your password',
      `<p>Hi ${safeName},</p>
       <p>We received a request to reset your SpareSell password. Click the button below to choose a new password:</p>
       <p style="margin:20px 0;"><a href="${safeUrl}" style="display:inline-block;background:#EF1717;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600;">Reset Password</a></p>
       <p style="font-size:12px;color:#6B7280;">This link expires in 1 hour and can only be used once. All existing sessions will be signed out after reset.</p>`
    ),
    text: `Hi ${fullName},\n\nReset your SpareSell password using this single-use link (expires in 1 hour):\n${resetUrl}\n`,
  };
}

export function orderConfirmationEmail(params: {
  orderNumber: string;
  customerName: string;
  totalLkr: number;
  paymentMethod: string;
  deliveryDistrict: string;
  etaLabel: string;
  trackingUrl: string;
}) {
  const formattedTotal = `Rs. ${params.totalLkr.toLocaleString('en-LK')}`;
  const methodLabel =
    params.paymentMethod === 'BANK_TRANSFER' || params.paymentMethod === 'BANK_SLIP'
      ? 'Bank Transfer (Awaiting Slip Verification)'
      : 'Cash on Delivery (Pending Confirmation)';
  return {
    template: 'ORDER_CONFIRMATION' as const,
    subject: `Order Received — ${params.orderNumber}`,
    html: wrapEmailLayout(
      `Order ${params.orderNumber} received`,
      `<p>Hi ${escapeHtml(params.customerName)},</p>
       <p>Thank you for ordering from SpareSell. Your stock has been reserved.</p>
       <ul style="padding-left:18px;">
         <li><strong>Order Number:</strong> ${escapeHtml(params.orderNumber)}</li>
         <li><strong>Total Payable:</strong> ${escapeHtml(formattedTotal)}</li>
         <li><strong>Payment Method:</strong> ${escapeHtml(methodLabel)}</li>
         <li><strong>Delivery District:</strong> ${escapeHtml(params.deliveryDistrict)}</li>
         <li><strong>Estimated Delivery:</strong> ${escapeHtml(params.etaLabel)}</li>
       </ul>
       <p style="margin:20px 0;"><a href="${escapeHtml(params.trackingUrl)}" style="display:inline-block;background:#08264B;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600;">Track My Order</a></p>`
    ),
    text: `Hi ${params.customerName},\n\nOrder ${params.orderNumber} received.\nTotal: ${formattedTotal}\nPayment: ${methodLabel}\nDistrict: ${params.deliveryDistrict}\nEstimated Delivery: ${params.etaLabel}\nTrack: ${params.trackingUrl}\n`,
  };
}

export function paymentStatusEmail(params: {
  orderNumber: string;
  customerName: string;
  status: 'SLIP_APPROVED' | 'SLIP_REJECTED' | 'COD_CONFIRMED' | 'CANCELLED';
  details: string;
  ordersUrl?: string;
}) {
  const titleMap = {
    SLIP_APPROVED: `Payment Confirmed — ${params.orderNumber}`,
    SLIP_REJECTED: `Action Needed: Bank Slip Rejected — ${params.orderNumber}`,
    COD_CONFIRMED: `COD Order Confirmed — ${params.orderNumber}`,
    CANCELLED: `Order Cancelled — ${params.orderNumber}`,
  };
  const actionHtml = params.ordersUrl
    ? `<p style="margin:20px 0;"><a href="${escapeHtml(params.ordersUrl)}" style="display:inline-block;background:#08264B;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600;">View Order</a></p>`
    : '';
  return {
    template: 'PAYMENT_UPDATE' as const,
    subject: titleMap[params.status],
    html: wrapEmailLayout(
      titleMap[params.status],
      `<p>Hi ${escapeHtml(params.customerName)},</p>
       <p>${escapeHtml(params.details)}</p>
       ${actionHtml}`
    ),
    text: `Hi ${params.customerName},\n\n${params.details}\n${params.ordersUrl ? `\nView order: ${params.ordersUrl}\n` : ''}`,
  };
}

export function deliveryUpdateEmail(params: {
  orderNumber: string;
  subOrderNumber: string;
  customerName: string;
  status: string;
  courierPartner?: string | null;
  waybillCode?: string | null;
}) {
  const statusLabel =
    params.status === 'DELIVERED'
      ? 'Delivered'
      : params.status === 'DISPATCHED'
      ? 'Dispatched with Courier'
      : params.status.replaceAll('_', ' ');
  const courierLine =
    params.courierPartner || params.waybillCode
      ? `Courier: ${params.courierPartner ?? 'SpareSell Courier'}${
          params.waybillCode ? ` • Waybill: ${params.waybillCode}` : ''
        }`
      : '';
  return {
    template: 'DELIVERY_UPDATE' as const,
    subject: `Delivery Update (${statusLabel}) — ${params.orderNumber}`,
    html: wrapEmailLayout(
      `Parcel ${params.subOrderNumber}: ${statusLabel}`,
      `<p>Hi ${escapeHtml(params.customerName)},</p>
       <p>Your parcel <strong>${escapeHtml(params.subOrderNumber)}</strong> for order <strong>${escapeHtml(params.orderNumber)}</strong> is now <strong>${escapeHtml(statusLabel)}</strong>.</p>
       ${courierLine ? `<p>${escapeHtml(courierLine)}</p>` : ''}`
    ),
    text: `Hi ${params.customerName},\n\nYour parcel ${params.subOrderNumber} for order ${params.orderNumber} is now ${statusLabel}.\n${courierLine}\n`,
  };
}

export function supportNotificationEmail(params: {
  ticketId: string;
  category: string;
  message: string;
  isReply: boolean;
}) {
  const subject = params.isReply
    ? `New reply on SpareSell Support Case ${params.ticketId.slice(0, 8)}`
    : `SpareSell Support Case Created — ${params.category}`;
  const heading = params.isReply
    ? 'SpareSell Support replied to your case'
    : 'We received your support request';
  return {
    template: (params.isReply ? 'SUPPORT_REPLY' : 'SUPPORT_CREATED') as
      | 'SUPPORT_REPLY'
      | 'SUPPORT_CREATED',
    subject,
    html: wrapEmailLayout(
      heading,
      `<p><strong>Case ID:</strong> ${escapeHtml(params.ticketId)}</p>
       <p><strong>Category:</strong> ${escapeHtml(params.category)}</p>
       <p style="background:#F4F7FC;padding:12px 14px;border-radius:10px;white-space:pre-wrap;">${escapeHtml(params.message)}</p>
       <p style="font-size:12px;color:#6B7280;">Use your private case access key on the SpareSell Support page to view updates and reply.</p>`
    ),
    text: `${heading}\nCase ID: ${params.ticketId}\nCategory: ${params.category}\n\n${params.message}\n`,
  };
}
