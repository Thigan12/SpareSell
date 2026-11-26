import type { Metadata } from 'next';
import { Mail, MessageSquare, PhoneCall } from 'lucide-react';
import { buildFaqJsonLd } from '@sparesell/shared';
import { Card, SectionHeading } from '@sparesell/ui';
import { JsonLdScript } from '@/components/seo/json-ld-script';
import { SupportTicketForm } from '@/components/support/support-ticket-form';
import { MARKETPLACE_FAQS } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: 'Customer Support, Fitment Help & Returns',
  description:
    'Get help with Sri Lanka vehicle chassis lookup, Bank Slip verification, Cash on Delivery limits, and SpareSell Fitment Guarantee returns.',
};

export default function SupportPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <JsonLdScript
        id="support-faq-jsonld"
        data={buildFaqJsonLd(MARKETPLACE_FAQS)}
      />

      <SectionHeading
        as="h1"
        title="Customer Support & Returns Center"
        subtitle="Need help verifying a chassis number, tracking a Bank Slip approval, or returning an item? Our Sri Lanka support team is ready."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <div className="w-11 h-11 rounded-xl bg-[#E6F0FF] text-[#08264B] flex items-center justify-center mb-4">
            <PhoneCall className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-heading font-bold text-base text-[#08264B]">
            Parts Fitment Hotline
          </h2>
          <p className="text-xs text-[#6B7280] mt-1 mb-3">
            Mon–Sat, 8:30 AM – 7:00 PM (SLST)
          </p>
          <p className="font-heading font-bold text-lg text-[#EF1717]">
            +94 11 2 884 900
          </p>
        </Card>

        <Card>
          <div className="w-11 h-11 rounded-xl bg-[#E6F0FF] text-[#08264B] flex items-center justify-center mb-4">
            <MessageSquare className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-heading font-bold text-base text-[#08264B]">
            WhatsApp Chassis Lookup
          </h2>
          <p className="text-xs text-[#6B7280] mt-1 mb-3">
            Send your revenue license or chassis photo
          </p>
          <p className="font-heading font-bold text-lg text-[#08264B]">
            +94 77 450 9920
          </p>
        </Card>

        <Card>
          <div className="w-11 h-11 rounded-xl bg-[#E6F0FF] text-[#08264B] flex items-center justify-center mb-4">
            <Mail className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-heading font-bold text-base text-[#08264B]">
            Email &amp; Payment Disputes
          </h2>
          <p className="text-xs text-[#6B7280] mt-1 mb-3">
            Response within 4 business hours
          </p>
          <p className="font-heading font-bold text-base text-[#08264B]">
            support@sparesell.lk
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-xl font-heading font-semibold text-[#08264B]">
            Frequently Asked Questions
          </h2>
          {MARKETPLACE_FAQS.map((faq, idx) => (
            <Card key={faq.question} padding="sm">
              <h3 className="font-heading font-bold text-sm text-[#08264B]">
                {idx + 1}. {faq.question}
              </h3>
              <p className="text-xs text-[#6B7280] mt-1.5 leading-relaxed">
                {faq.answer}
              </p>
            </Card>
          ))}
        </div>

        <div className="lg:col-span-6">
          <SupportTicketForm />
        </div>
      </div>
    </div>
  );
}
