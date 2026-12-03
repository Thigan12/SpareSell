import { revalidatePath } from 'next/cache';
import {
  prisma,
  sendTransactionalEmail,
  supportNotificationEmail,
} from '@sparesell/database';
import { supportReplySchema, supportStatusSchema } from '@sparesell/shared';
import { requireRole } from '@/server/auth/session';
import { recordLiveAudit } from '@/server/services/live-audit';

const statuses = supportStatusSchema.options;

async function updateCase(form: FormData) {
  'use server';
  const actor = await requireRole(['SUPER_ADMIN']);
  const id = String(form.get('id') ?? '');
  const status = supportStatusSchema.parse(form.get('status'));
  const rawReply = String(form.get('reply') ?? '').trim();
  const reply = rawReply ? supportReplySchema.parse(rawReply) : undefined;
  const ticket = await prisma.$transaction(async (tx) => {
    const current = await tx.marketplaceSupportTicket.findUniqueOrThrow({ where: { id } });
    await tx.marketplaceSupportTicket.update({
      where: { id },
      data: {
        status, resolvedAt: status === 'RESOLVED' ? current.resolvedAt ?? new Date() : null,
        assignedToEmail: form.get('assign') === 'on' ? actor.email : undefined,
        replies: reply ? { create: { authorRole: 'ADMIN', message: reply } } : undefined,
      },
    });
    await recordLiveAudit(tx, actor, {
      action: 'SYSTEM_SETTINGS_UPDATE', entityType: 'ORDER', entityId: id,
      summary: `Updated support case ${id} from ${current.status} to ${status}`,
    });
    return current;
  });
  if (reply && ticket.customerEmail) {
    const tpl = supportNotificationEmail({
      ticketId: ticket.id,
      category: ticket.category,
      message: reply,
      isReply: true,
    });
    await sendTransactionalEmail({
      to: ticket.customerEmail,
      ...tpl,
      entityId: ticket.id,
    });
  }
  revalidatePath('/support-cases');
}

export default async function SupportCasesPage() {
  await requireRole(['SUPER_ADMIN']);
  const tickets = await prisma.marketplaceSupportTicket.findMany({
    omit: { accessTokenHash: true },
    include: { replies: { orderBy: { createdAt: 'asc' }, take: 200 } },
    orderBy: { createdAt: 'desc' }, take: 100,
  });
  return (
    <main className="space-y-5">
      <h1 className="text-2xl font-bold">Support cases</h1>
      {tickets.length === 0 && <p>No cases yet.</p>}
      {tickets.map((ticket) => (
        <article key={ticket.id} className="space-y-3 rounded-xl border bg-white p-4">
          <header className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold">{ticket.category}</h2>
              <p className="break-all text-xs text-slate-600">Case {ticket.id}{ticket.orderNumber && ` · ${ticket.orderNumber}`}</p>
              {ticket.orderItemId && <p className="text-xs text-slate-600">Order item {ticket.orderItemId}</p>}
            </div>
            <p className="text-xs">{ticket.source === 'SHOP' ? 'Shop escalation' : 'Customer request'} · {ticket.assignedToEmail ?? 'Unassigned'}</p>
          </header>
          <p className="whitespace-pre-wrap text-sm">{ticket.description}</p>
          {ticket.replies.map((reply) => <p key={reply.id} className="whitespace-pre-wrap border-l pl-3 text-sm">
            <strong>{reply.authorRole === 'ADMIN' ? 'SpareSell' : 'Customer'}</strong> · {reply.message}
          </p>)}
          <form action={updateCase} className="grid gap-2 sm:grid-cols-2">
            <input type="hidden" name="id" value={ticket.id} />
            <label className="text-sm">Status
              <select name="status" className="mt-1 block w-full rounded border p-2" defaultValue={ticket.status}>
                {statuses.map((status) => <option value={status} key={status}>{status.toLowerCase().replaceAll('_', ' ')}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="assign" />Assign to me</label>
            <label className="text-sm sm:col-span-2">Reply to {ticket.source === 'SHOP' ? 'shop' : 'customer'}
              <textarea name="reply" maxLength={2000} rows={2} className="mt-1 block w-full rounded border p-2" />
            </label>
            <button className="justify-self-start rounded bg-brandNavy px-3 py-2 text-sm text-white">Save case</button>
          </form>
        </article>
      ))}
    </main>
  );
}
