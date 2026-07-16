import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";

interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
}

interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

const SERVICE_TYPES = [
  "Plumbing",
  "Electrical",
  "HVAC",
  "Cleaning",
  "Landscaping",
  "Roofing",
  "Painting",
  "General Repair",
  "Other",
];

export default function QuoteBuilder() {
  const { user } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState<number | "">("");
  const [serviceType, setServiceType] = useState("");
  const [lineItems, setLineItems] = useState<LineItem[]>([{ description: "", quantity: 1, unitPrice: 0 }]);
  const [laborHours, setLaborHours] = useState(0);
  const [laborRate, setLaborRate] = useState(0);
  const [materialsCost, setMaterialsCost] = useState(0);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // New customer inline form
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: "", email: "", phone: "" });
  const [addingCustomer, setAddingCustomer] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("quoteflow_token");
    fetch("/api/customers", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setCustomers)
      .catch(() => {});
  }, []);

  async function addCustomer() {
    if (!newCustomer.name || !newCustomer.email || !newCustomer.phone) return;
    setAddingCustomer(true);
    const token = localStorage.getItem("quoteflow_token");
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(newCustomer),
    });
    if (res.ok) {
      const c = await res.json();
      setCustomers((prev) => [...prev, c]);
      setCustomerId(c.id);
      setShowNewCustomer(false);
      setNewCustomer({ name: "", email: "", phone: "" });
    }
    setAddingCustomer(false);
  }

  function addLineItem() {
    setLineItems([...lineItems, { description: "", quantity: 1, unitPrice: 0 }]);
  }

  function removeLineItem(idx: number) {
    if (lineItems.length === 1) return;
    setLineItems(lineItems.filter((_, i) => i !== idx));
  }

  function updateLineItem(idx: number, field: keyof LineItem, value: string | number) {
    const updated = [...lineItems];
    (updated[idx] as any)[field] = field === "description" ? value : Number(value) || 0;
    setLineItems(updated);
  }

  const lineItemsTotal = lineItems.reduce((sum, li) => sum + li.quantity * li.unitPrice, 0);
  const laborTotal = laborHours * laborRate;
  const grandTotal = lineItemsTotal + laborTotal + materialsCost;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customerId || !serviceType) {
      setError("Please select a customer and service type.");
      return;
    }
    setSubmitting(true);
    setError("");
    const token = localStorage.getItem("quoteflow_token");
    const res = await fetch("/api/quotes", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        customerId,
        serviceType,
        lineItems: lineItems.filter((li) => li.description),
        laborHours,
        laborRate,
        materialsCost,
        notes,
      }),
    });
    if (res.ok) {
      const quote = await res.json();
      window.location.hash = `quotes/${quote.id}`;
    } else {
      const data = await res.json();
      setError(data.error || "Failed to create quote");
    }
    setSubmitting(false);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <a href="#quotes" className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </a>
          <h1 className="text-2xl font-bold text-gray-900">New Quote</h1>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 text-sm rounded-lg p-3 mb-6">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Customer Selection */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Customer</h2>
            {!showNewCustomer ? (
              <div className="flex gap-3">
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value ? Number(e.target.value) : "")}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                >
                  <option value="">Select a customer...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} — {c.email}</option>
                  ))}
                </select>
                <button type="button" onClick={() => setShowNewCustomer(true)} className="btn-secondary text-sm !px-4 !py-2 whitespace-nowrap">
                  + Add New
                </button>
              </div>
            ) : (
              <div className="space-y-3 p-4 bg-gray-50 rounded-lg">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input placeholder="Name *" value={newCustomer.name} onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                  <input placeholder="Email *" type="email" value={newCustomer.email} onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                  <input placeholder="Phone *" type="tel" value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
                <div className="flex gap-2 justify-end">
                  <button type="button" onClick={() => setShowNewCustomer(false)} className="btn-secondary text-sm !px-3 !py-1.5">Cancel</button>
                  <button type="button" onClick={addCustomer} disabled={addingCustomer}
                    className="btn-primary text-sm !px-3 !py-1.5 disabled:opacity-50">
                    {addingCustomer ? "Adding..." : "Add Customer"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Service Type */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Service Type</h2>
            <select value={serviceType} onChange={(e) => setServiceType(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none">
              <option value="">Select service type...</option>
              {SERVICE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          {/* Line Items */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Line Items</h2>
              <button type="button" onClick={addLineItem} className="text-sm text-brand-600 hover:text-brand-700 font-medium">
                + Add Item
              </button>
            </div>
            <div className="space-y-3">
              {lineItems.map((li, idx) => (
                <div key={idx} className="flex gap-2 items-start">
                  <input placeholder="Description" value={li.description}
                    onChange={(e) => updateLineItem(idx, "description", e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                  <input type="number" placeholder="Qty" value={li.quantity || ""}
                    onChange={(e) => updateLineItem(idx, "quantity", e.target.value)}
                    className="w-20 px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none text-center" />
                  <input type="number" step="0.01" placeholder="Price" value={li.unitPrice || ""}
                    onChange={(e) => updateLineItem(idx, "unitPrice", e.target.value)}
                    className="w-28 px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none text-right" />
                  {lineItems.length > 1 && (
                    <button type="button" onClick={() => removeLineItem(idx)}
                      className="p-2 text-gray-400 hover:text-red-500">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </div>
            {lineItemsTotal > 0 && (
              <p className="text-right text-sm text-gray-500 mt-3">Items subtotal: ${lineItemsTotal.toFixed(2)}</p>
            )}
          </div>

          {/* Labor & Materials */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Labor &amp; Materials</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Labor Hours</label>
                <input type="number" step="0.5" value={laborHours || ""} onChange={(e) => setLaborHours(Number(e.target.value) || 0)}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hourly Rate ($)</label>
                <input type="number" step="0.01" value={laborRate || ""} onChange={(e) => setLaborRate(Number(e.target.value) || 0)}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Materials ($)</label>
                <input type="number" step="0.01" value={materialsCost || ""} onChange={(e) => setMaterialsCost(Number(e.target.value) || 0)}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
              </div>
            </div>
            {laborTotal > 0 && (
              <p className="text-right text-sm text-gray-500 mt-3">Labor: ${laborTotal.toFixed(2)}</p>
            )}
          </div>

          {/* Notes */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Notes</h2>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3}
              placeholder="Additional notes for the customer..."
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand-500 outline-none resize-none" />
          </div>

          {/* Total & Submit */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-500">Total Quote</p>
              <p className="text-3xl font-bold text-gray-900">${grandTotal.toFixed(2)}</p>
            </div>
            <button type="submit" disabled={submitting} className="btn-primary px-8 py-3 disabled:opacity-50">
              {submitting ? "Creating..." : "Create Quote"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
