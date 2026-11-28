'use client';

import React, { useEffect, useState } from 'react';
import {
  Car,
  Clock,
  Contact2,
  DollarSign,
  Edit2,
  FileText,
  Mail,
  MapPin,
  Phone,
  Plus,
  Receipt,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  CustomerPurchaseRecord,
  ShopCustomer,
  ShopRole,
} from '@sparesell/shared';

interface CustomersManagerClientProps {
  shopId: string;
  role: ShopRole;
  initialCustomers: ShopCustomer[];
}

export function CustomersManagerClient({
  shopId,
  role,
  initialCustomers,
}: CustomersManagerClientProps) {
  const [customers, setCustomers] = useState<ShopCustomer[]>(initialCustomers);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<ShopCustomer | null>(null);
  const [purchaseHistory, setPurchaseHistory] = useState<CustomerPurchaseRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<ShopCustomer | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form fields
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formVehicles, setFormVehicles] = useState<string[]>(['']);

  // Escape key handler to close active modals
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (selectedCustomer) {
          setSelectedCustomer(null);
        } else if (modalOpen) {
          setModalOpen(false);
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCustomer, modalOpen]);

  // Filter customers by search
  const filteredCustomers = customers.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    const cleanQ = q.replace(/[^a-z0-9]/g, '');
    const phoneMatch = c.phone.replace(/[^0-9]/g, '').includes(cleanQ);
    const nameMatch = c.name.toLowerCase().includes(q);
    const vehicleMatch = c.vehicleRegs.some((v) =>
      v.toLowerCase().replace(/[^a-z0-9]/g, '').includes(cleanQ)
    );
    return phoneMatch || nameMatch || vehicleMatch;
  });

  // Aggregated CRM stats
  const totalSpendAll = customers.reduce((sum, c) => sum + c.totalSpendLkr, 0);
  const totalCreditAll = customers.reduce((sum, c) => sum + c.outstandingCreditLkr, 0);
  const customersWithCredit = customers.filter((c) => c.outstandingCreditLkr > 0).length;

  function openCreateModal() {
    setEditingCustomer(null);
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormAddress('');
    setFormNotes('');
    setFormVehicles(['']);
    setErrorMessage(null);
    setModalOpen(true);
  }

  function openEditModal(customer: ShopCustomer) {
    setEditingCustomer(customer);
    setFormName(customer.name);
    setFormPhone(customer.phone);
    setFormEmail(customer.email || '');
    setFormAddress(customer.address || '');
    setFormNotes(customer.notes || '');
    setFormVehicles(customer.vehicleRegs.length > 0 ? [...customer.vehicleRegs] : ['']);
    setErrorMessage(null);
    setModalOpen(true);
  }

  async function handleViewLedger(customer: ShopCustomer) {
    setSelectedCustomer(customer);
    setLoadingHistory(true);
    try {
      const res = await fetch(`/api/v1/customers/${customer.id}`);
      const data = await res.json();
      if (res.ok) {
        setPurchaseHistory(data.purchaseHistory || []);
      }
    } catch {
      setPurchaseHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  }

  function handleAddVehicleField() {
    setFormVehicles([...formVehicles, '']);
  }

  function handleVehicleChange(index: number, value: string) {
    const updated = [...formVehicles];
    updated[index] = value.toUpperCase();
    setFormVehicles(updated);
  }

  function handleRemoveVehicleField(index: number) {
    const updated = formVehicles.filter((_, i) => i !== index);
    setFormVehicles(updated.length > 0 ? updated : ['']);
  }

  async function handleSaveCustomer(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMessage(null);

    const vehicleRegs = formVehicles.map((v) => v.trim()).filter(Boolean);
    const payload = {
      name: formName.trim(),
      phone: formPhone.trim(),
      email: formEmail.trim() || undefined,
      address: formAddress.trim() || undefined,
      notes: formNotes.trim() || undefined,
      vehicleRegs,
    };

    try {
      const url = editingCustomer
        ? `/api/v1/customers/${editingCustomer.id}`
        : '/api/v1/customers';
      const method = editingCustomer ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Failed to save customer');
        return;
      }

      if (editingCustomer) {
        setCustomers((prev) =>
          prev.map((c) => (c.id === editingCustomer.id ? data.customer : c))
        );
        if (selectedCustomer?.id === editingCustomer.id) {
          setSelectedCustomer(data.customer);
        }
      } else {
        setCustomers((prev) => [data.customer, ...prev]);
      }

      setModalOpen(false);
    } catch {
      setErrorMessage('Network error while saving customer');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Customer Records & CRM
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track frequent buyers, fleet garages, vehicle histories, and credit ledgers.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-600 focus:ring-offset-2"
        >
          <Plus className="h-4 w-4" />
          Add New Customer
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Customers
            </span>
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black tracking-tight text-slate-900">
            {customers.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">Registered partner shop accounts</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Outstanding Credit
            </span>
            <div className="rounded-xl bg-red-50 p-2.5 text-red-600">
              <ShieldAlert className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black tracking-tight text-red-600">
            Rs. {totalCreditAll.toLocaleString()}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Across {customersWithCredit} customer{customersWithCredit === 1 ? '' : 's'} on credit
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Customer Spend
            </span>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black tracking-tight text-emerald-700">
            Rs. {totalSpendAll.toLocaleString()}
          </div>
          <p className="mt-1 text-xs text-slate-500">Lifetime counter purchases</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Average Spend
            </span>
            <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600">
              <Receipt className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black tracking-tight text-slate-900">
            Rs.{' '}
            {customers.length > 0
              ? Math.round(totalSpendAll / customers.length).toLocaleString()
              : 0}
          </div>
          <p className="mt-1 text-xs text-slate-500">Per registered customer profile</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search customers by mobile number (e.g. 0771234567), vehicle reg (e.g. CBA-9104), or garage name..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 shadow-sm transition focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
        />
      </div>

      {/* Customers Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="border-b border-slate-200 bg-slate-50/75 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th scope="col" className="px-5 py-3.5">
                  Customer / Garage
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Mobile Number
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Registered Vehicles
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Visits & Last Seen
                </th>
                <th scope="col" className="px-5 py-3.5 text-right">
                  Lifetime Spend
                </th>
                <th scope="col" className="px-5 py-3.5 text-right">
                  Credit Due
                </th>
                <th scope="col" className="px-5 py-3.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-normal">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    <Contact2 className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 font-medium text-slate-600">No customers found</p>
                    <p className="text-xs text-slate-400">
                      Try searching with a different mobile number or vehicle plate.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => (
                  <tr key={cust.id} className="transition hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900">{cust.name}</div>
                      {cust.notes && (
                        <div className="line-clamp-1 text-xs text-slate-400">
                          {cust.notes}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 font-medium text-slate-800">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {cust.phone}
                      </div>
                      {cust.email && (
                        <div className="flex items-center gap-1 text-xs text-slate-400">
                          <Mail className="h-3 w-3" />
                          {cust.email}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {cust.vehicleRegs.length > 0 ? (
                          cust.vehicleRegs.map((v) => (
                            <span
                              key={v}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-semibold tracking-wide text-slate-700"
                            >
                              <Car className="h-3 w-3 text-slate-500" />
                              {v}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs italic text-slate-400">No vehicle</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900">
                        {cust.visitCount} visit{cust.visitCount === 1 ? '' : 's'}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-400">
                        <Clock className="h-3 w-3" />
                        {cust.lastVisitDate ? cust.lastVisitDate.slice(0, 10) : 'Never'}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="font-bold text-slate-900">
                        Rs. {cust.totalSpendLkr.toLocaleString()}
                      </div>
                      <div className="text-xs text-slate-400">
                        Avg: Rs.{' '}
                        {cust.visitCount > 0
                          ? Math.round(cust.totalSpendLkr / cust.visitCount).toLocaleString()
                          : 0}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {cust.outstandingCreditLkr > 0 ? (
                        <span className="inline-flex rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
                          Rs. {cust.outstandingCreditLkr.toLocaleString()}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                          Settled
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleViewLedger(cust)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-orange-600"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Ledger
                        </button>
                        <button
                          onClick={() => openEditModal(cust)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-800"
                          title="Edit Customer"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Purchase History Ledger Drawer / Modal */}
      {selectedCustomer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cust-ledger-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCustomer(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-3xl bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 id="cust-ledger-title" className="text-xl font-bold text-slate-900">
                    {selectedCustomer.name}
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {selectedCustomer.phone}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Customer Purchase Ledger & Registered Fleet
                </p>
              </div>
              <button
                type="button"
                aria-label="Close customer purchase history modal"
                onClick={() => setSelectedCustomer(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Profile Summary Strip */}
            <div className="grid grid-cols-2 gap-4 border-b border-slate-200 bg-slate-50/50 p-6 sm:grid-cols-4">
              <div>
                <span className="text-xs font-medium text-slate-500">Fleet Vehicles</span>
                <div className="mt-1 flex flex-wrap gap-1">
                  {selectedCustomer.vehicleRegs.length > 0 ? (
                    selectedCustomer.vehicleRegs.map((v) => (
                      <span
                        key={v}
                        className="rounded bg-slate-200 px-1.5 py-0.5 text-xs font-bold text-slate-800"
                      >
                        {v}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">None</span>
                  )}
                </div>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500">Total Visits</span>
                <div className="mt-1 text-lg font-bold text-slate-900">
                  {selectedCustomer.visitCount} visits
                </div>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500">Lifetime Spend</span>
                <div className="mt-1 text-lg font-bold text-emerald-700">
                  Rs. {selectedCustomer.totalSpendLkr.toLocaleString()}
                </div>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500">Credit Balance</span>
                <div
                  className={`mt-1 text-lg font-bold ${
                    selectedCustomer.outstandingCreditLkr > 0
                      ? 'text-red-600'
                      : 'text-slate-700'
                  }`}
                >
                  Rs. {selectedCustomer.outstandingCreditLkr.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Ledger Table */}
            <div className="flex-1 overflow-y-auto p-6">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
                Itemized Purchase Ledger
              </h3>
              {loadingHistory ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  Loading purchase history...
                </div>
              ) : purchaseHistory.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                  <Receipt className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-600">
                    No purchase records yet
                  </p>
                  <p className="text-xs text-slate-400">
                    Counter bills associated with {selectedCustomer.phone} will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase text-slate-600">
                      <tr>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Invoice #</th>
                        <th className="px-4 py-3">Part Name & SKU</th>
                        <th className="px-4 py-3">Vehicle</th>
                        <th className="px-4 py-3 text-center">Qty</th>
                        <th className="px-4 py-3 text-right">Unit Price</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3">Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {purchaseHistory.map((rec, i) => (
                        <tr key={`${rec.invoiceId}-${rec.stockItemId}-${i}`} className="hover:bg-slate-50">
                          <td className="px-4 py-3 text-slate-500">
                            {rec.date.slice(0, 10)}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {rec.invoiceNumber}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-800">{rec.partName}</div>
                            <div className="font-mono text-[10px] text-slate-400">{rec.sku}</div>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-700">
                            {rec.vehicleReg || '-'}
                          </td>
                          <td className="px-4 py-3 text-center font-bold text-slate-800">
                            {rec.qty}
                          </td>
                          <td className="px-4 py-3 text-right">
                            Rs. {rec.unitPriceLkr.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-slate-900">
                            Rs. {rec.lineTotalLkr.toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                              {rec.paymentMode}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-slate-200 px-6 py-4 flex justify-end">
              <button
                onClick={() => setSelectedCustomer(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-form-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 id="customer-form-modal-title" className="text-lg font-bold text-slate-900">
                {editingCustomer ? 'Edit Customer Profile' : 'Add New Customer'}
              </h2>
              <button
                type="button"
                aria-label="Close customer form modal"
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorMessage && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSaveCustomer} className="mt-4 space-y-4">
              <div>
                <label htmlFor="customer-form-name" className="block text-xs font-semibold text-slate-700">
                  Full Name / Garage Name *
                </label>
                <input
                  id="customer-form-name"
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Kasun Auto Care / Sampath Silva"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
              </div>

              <div>
                <label htmlFor="customer-form-phone" className="block text-xs font-semibold text-slate-700">
                  Mobile Number (Sri Lankan format) *
                </label>
                <input
                  id="customer-form-phone"
                  type="text"
                  required
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="0771234567 or +94771234567"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Used as primary customer key for POS lookups.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700">
                    Vehicle Reg Numbers (Fleet / Personal)
                  </label>
                  <button
                    type="button"
                    onClick={handleAddVehicleField}
                    className="text-xs font-semibold text-orange-600 hover:text-orange-500"
                  >
                    + Add Vehicle
                  </button>
                </div>
                <div className="mt-1.5 space-y-2">
                  {formVehicles.map((reg, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={reg}
                        onChange={(e) => handleVehicleChange(idx, e.target.value)}
                        placeholder="e.g. WP CBA-9104 or WP CAD-5521"
                        className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-sm uppercase focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                      />
                      {formVehicles.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveVehicleField(idx)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="customer-form-email" className="block text-xs font-semibold text-slate-700">
                    Email (Optional)
                  </label>
                  <input
                    id="customer-form-email"
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="customer@example.com"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label htmlFor="customer-form-address" className="block text-xs font-semibold text-slate-700">
                    Address / City (Optional)
                  </label>
                  <input
                    id="customer-form-address"
                    type="text"
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                    placeholder="e.g. Colombo 10"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="customer-form-notes" className="block text-xs font-semibold text-slate-700">
                  Notes / Preferred Brands (Optional)
                </label>
                <textarea
                  id="customer-form-notes"
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Notes on customer fleet, discount agreement, or contact person..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-orange-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-500 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingCustomer ? 'Update Profile' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
