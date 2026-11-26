'use client';

import * as React from 'react';
import { supportTicketSchema } from '@sparesell/shared';
import { Button, Card, Input, Select, Textarea } from '@sparesell/ui';
import { useMarketplace } from '@/components/cart/marketplace-context';

export function SupportTicketForm() {
  const { showToast } = useMarketplace();
  const [orderNumber, setOrderNumber] = React.useState('');
  const [category, setCategory] = React.useState('Request Return / Refund');
  const [description, setDescription] = React.useState('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = supportTicketSchema.safeParse({
      orderNumber,
      category,
      description,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setOrderNumber('');
    setDescription('');
    showToast(
      `Support ticket created for ${parsed.data.orderNumber}. Our Sri Lanka team will reply shortly.`
    );
  };

  return (
    <Card className="bg-[#E6F0FF]/50 border-blue-200">
      <h2 className="text-xl font-heading font-bold text-[#08264B] mb-1">
        Submit Return, Bank Slip Query, or Support Ticket
      </h2>
      <p className="text-xs text-[#6B7280] mb-5">
        Enter your Customer Order ID to verify chassis compatibility, re-upload a
        bank slip, or schedule a return pickup.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Order Number"
          placeholder="e.g., ORD-2026-8841"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          error={errors.orderNumber}
        />

        <Select
          label="Issue Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          error={errors.category}
        >
          <option value="Request Return / Refund">Request Return / Refund</option>
          <option value="Bank Slip Verification Inquiry">
            Bank Slip Verification Inquiry
          </option>
          <option value="Verify Vehicle Compatibility (VIN / Chassis)">
            Verify Vehicle Compatibility (VIN / Chassis)
          </option>
          <option value="Delivery Delay Inquiry">Delivery Delay Inquiry</option>
          <option value="Merchant Invoice / Warranty Claim">
            Merchant Invoice / Warranty Claim
          </option>
        </Select>

        <Textarea
          label="Description"
          rows={3}
          placeholder="Describe the part SKU, chassis code, or bank transfer reference..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          error={errors.description}
        />

        <Button type="submit" variant="primary" size="md" fullWidth>
          Submit Support Ticket
        </Button>
      </form>
    </Card>
  );
}
