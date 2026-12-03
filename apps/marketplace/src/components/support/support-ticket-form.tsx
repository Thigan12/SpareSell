'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { supportCategories, supportTicketSchema } from '@sparesell/shared';
import { Button, Card, Input, Select, Textarea } from '@sparesell/ui';
import { useMarketplace } from '@/components/cart/marketplace-context';

interface CaseView {
  id: string;
  category: string;
  status: string;
  replies: Array<{ id: string; authorRole: string; message: string }>;
}

export function SupportTicketForm() {
  const { orders, refreshOrders } = useMarketplace();
  const [orderNumber, setOrderNumber] = useState('');
  const [orderItemId, setOrderItemId] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [category, setCategory] = useState<(typeof supportCategories)[number]>('Fitment question');
  const [description, setDescription] = useState('');
  const [key, setKey] = useState('');
  const [ticket, setTicket] = useState<CaseView>();
  const [reply, setReply] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);

  const initialRefresh = useState(() => refreshOrders)[0];
  useEffect(() => {
    void initialRefresh().catch(() => {});
    const number = new URLSearchParams(window.location.search).get('order');
    if (number) {
      setOrderNumber(number);
      setCategory('Wrong or damaged part');
    }
  }, [initialRefresh]);

  const order = orders.find((entry) => entry.orderNumber === orderNumber);
  const lines = order?.subOrders.flatMap((sub) => sub.items ?? []) ?? [];

  async function loadCase(accessKey: string, message?: string) {
    const response = await fetch('/api/v1/support-cases', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: accessKey, message }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? 'Could not open support case');
    setTicket(result.ticket);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = supportTicketSchema.safeParse({
      orderNumber: order?.orderNumber, orderKey: order?.trackingKey,
      orderItemId: orderItemId || undefined,
      customerEmail: customerEmail.trim() || undefined,
      category, description,
    });
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? 'Check your request');
      return;
    }
    setBusy(true);
    setFeedback('');
    try {
      const response = await fetch('/api/v1/forms/support', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(parsed.data),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Support request failed');
      setKey(result.key);
      setTicket({ id: result.id, category, status: 'OPEN', replies: [] });
      setDescription('');
      setFeedback('Case created. Save the private access key to check replies on another device.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Support request failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleCase(event: FormEvent<HTMLFormElement>, message?: string) {
    event.preventDefault();
    setBusy(true);
    setFeedback('');
    try {
      await loadCase(key.trim(), message);
      if (message) setReply('');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Could not open support case');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card id="support-request" className="space-y-6">
      <h2 className="text-xl font-heading font-bold text-[#08264B]">Request help</h2>
      <form onSubmit={submit} className="space-y-3">
        <Select label="Order" value={orderNumber} onChange={(event) => { setOrderNumber(event.target.value); setOrderItemId(''); }}>
          <option value="">No order selected</option>
          {orders.map((entry) =>
            <option key={entry.orderNumber} value={entry.orderNumber}>{entry.orderNumber}</option>)}
        </Select>
        {lines.length > 0 && (
          <Select label="Item" value={orderItemId} onChange={(event) => setOrderItemId(event.target.value)}>
            <option value="">Entire order</option>
            {lines.map((line) => <option key={line.id} value={line.id}>{line.name} · {line.sku}</option>)}
          </Select>
        )}
        <Select label="Issue" value={category} onChange={(event) => setCategory(event.target.value as typeof category)}>
          {supportCategories.map((entry) => <option key={entry}>{entry}</option>)}
        </Select>
        <Input
          label="Email for reply notifications (optional)"
          type="email"
          placeholder="you@example.lk"
          value={customerEmail}
          onChange={(event) => setCustomerEmail(event.target.value)}
        />
        <Textarea label="Description" rows={3} required maxLength={2000} value={description}
          placeholder="Describe the issue. Leave out payment credentials and full chassis numbers."
          onChange={(event) => setDescription(event.target.value)} />
        <Button type="submit" disabled={busy} variant="primary">Submit request</Button>
      </form>
      <form onSubmit={(event) => void handleCase(event)} className="space-y-2 border-t pt-4">
        <Input label="Private case access key" value={key} onChange={(event) => {
          setKey(event.target.value);
          setTicket(undefined);
        }} maxLength={64} autoComplete="off" />
        <Button type="submit" disabled={busy || !key.trim()} variant="outline">Check case status</Button>
      </form>
      {feedback && <p role="status" className="text-sm">{feedback}</p>}
      {ticket && (
        <section className="space-y-3 rounded border p-3" aria-label="Support case details">
          <h3 className="font-semibold">{ticket.category}</h3>
          <p className="break-all text-xs">Case {ticket.id}</p>
          <p className="text-sm capitalize">{ticket.status.toLowerCase().replaceAll('_', ' ')}</p>
          {ticket.replies.map((entry) => <p key={entry.id} className="whitespace-pre-wrap text-sm">
            <strong>{entry.authorRole === 'CUSTOMER' ? 'You' : 'SpareSell'}</strong> · {entry.message}
          </p>)}
          <form onSubmit={(event) => void handleCase(event, reply)} className="space-y-2">
            <Textarea label="Reply" value={reply} maxLength={2000} onChange={(event) => setReply(event.target.value)} />
            <Button type="submit" disabled={busy || reply.trim().length < 2} variant="outline">Send reply</Button>
          </form>
        </section>
      )}
    </Card>
  );
}
