'use client';

import { useState, type FormEvent } from 'react';
import { Button, Select, Textarea } from '@sparesell/ui';

interface Issue {
  id: string;
  category: string;
  status: string;
  description: string;
  replies?: Array<{ id: string; message: string }>;
}

export function OrderIssues({ orderId }: { orderId: string }) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [category, setCategory] = useState('Missing stock');
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState('');
  const url = `/api/v1/online-orders/${encodeURIComponent(orderId)}/issues`;

  async function load() {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Could not load order issues');
      const result = await response.json();
      setIssues(result.issues);
      setLoaded(true);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Could not load order issues');
    }
  }

  async function report(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFeedback('');
    try {
      const response = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, description }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not report issue');
      setDescription('');
      setFeedback(`Case ${result.issue.id} sent to Super Admin.`);
      await load();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Could not report issue');
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="rounded border p-3" onToggle={(event) => {
      if (event.currentTarget.open) void load();
    }}>
      <summary className="cursor-pointer text-sm font-semibold">Report or view an order issue</summary>
      <div className="space-y-3 pt-3">
        {loaded && issues.length === 0 && <p className="text-xs">No reported issues.</p>}
        {issues.map((issue) => (
          <div key={issue.id} className="space-y-1 rounded border p-2 text-xs">
            <strong>{issue.category} · {issue.status.toLowerCase().replaceAll('_', ' ')}</strong>
            <p className="break-all">Case {issue.id}</p>
            <p className="whitespace-pre-wrap">{issue.description}</p>
            {issue.replies?.map((reply) => <p className="whitespace-pre-wrap" key={reply.id}>SpareSell · {reply.message}</p>)}
          </div>
        ))}
        <form onSubmit={report} className="space-y-2">
          <Select label="Issue" value={category} onChange={(event) => setCategory(event.target.value)}>
            {['Missing stock', 'Damaged item', 'Wrong part or fitment', 'Courier issue'].map((value) => <option key={value}>{value}</option>)}
          </Select>
          <Textarea label="What happened?" value={description} onChange={(event) => setDescription(event.target.value)}
            rows={2} required minLength={10} maxLength={2000} />
          <Button type="submit" variant="outline" disabled={busy}>Send to Super Admin</Button>
        </form>
        {feedback && <p role="status" className="break-all text-xs">{feedback}</p>}
      </div>
    </details>
  );
}
