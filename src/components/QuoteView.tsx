import { useState, useEffect } from "react";
import AppLayout from "./AppLayout";

interface QuoteData {
  id: number;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  service_type: string;
  line_items: { description: string; quantity: number; unitPrice: number }[];
  labor_hours: number;
  labor_rate: number;
  materials_cost: number;
  notes: string;
  status: string;
  created_at: string;
  sent_at: string | null;
}

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700",
  sent: "bg-blue-100 text-blue-700",
  accepted: "bg-green-100 text-green-700",
  declined: "bg-red-100 text-red-700",
};

export default function QuoteView({ id }: { id: string }) {
  const [quote, setQuote] = useState<QuoteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("quoteflow_token");
    fetch(`/api/quotes/${id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setQuote)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  async function sendQuote() {
    if (!quote) return;
    setSending(true);
    const token = localStorage.getItem("quoteflow_token");
    const res = await fetch(`/api/quotes/${quote.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: "sent" }),
    });
    if (res.ok) {
      setQuote({ ...quote, status: "sent", sent_at: new Date().toISOString() });
    }
    setSending(false);
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full" />
        </div>
      </AppLayout>
    );
  }

  if (!quote) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <p className="text-gray-500">Quote not found.</p>
            <a href="#quotes" className="text-brand-600 text-sm font-medium mt-2 inline-block">Back to Quotes</a>
          </div>
        </div>
      </AppLayout>
    );
  }

  const itemsTotal = quote.line_items.reduce((sum, li) => sum + li.quantity * li.unitPrice, 0);
  const laborTotal = quote.labor_hours * quote.labor_rate;
  const grandTotal = itemsTotal + laborTotal + quote.materials_cost;

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <a href="#quotes" className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </a>
          <h1 className="text-2xl font-bold text-gray-900">Quote #{quote.id}</h1>
          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[quote.status]}`}>
            {quote.status.charAt(0).toUpperCase() + quote.status.slice(1)}
          </span>
        </div>

        {/* Customer Info */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-3">Customer</h2>
          <p className="text-lg font-semibold text-gray-900">{quote.customer_name}</p>
          <p className="text-sm text-gray-600">{quote.customer_email} &middot; {quote.customer_phone}</p>
        </div>

        {/* Service + Line Items */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-3">Service</h2>
          <p className="text-lg font-semibold text-gray-900 mb-4">{quote.service_type}</p>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 font-medium text-gray-500">Item</th>
                <th className="text-center py-2 font-medium text-gray-500 w-16">Qty</th>
                <th className="text-right py-2 font-medium text-gray-500 w-24">Price</th>
                <th className="text-right py-2 font-medium text-gray-500 w-24">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {quote.line_items.map((li, i) => (
                <tr key={i}>
                  <td className="py-2 text-gray-900">{li.description}</td>
                  <td className="py-2 text-center text-gray-600">{li.quantity}</td>
                  <td className="py-2 text-right text-gray-600">${li.unitPrice.toFixed(2)}</td>
                  <td className="py-2 text-right text-gray-900 font-medium">${(li.quantity * li.unitPrice).toFixed(2)}</td>
                </tr>
              ))}
              {itemsTotal > 0 && (
                <tr className="border-t border-gray-100">
                  <td colSpan={3} className="py-2 text-right text-sm text-gray-500">Subtotal</td>
                  <td className="py-2 text-right font-medium">${itemsTotal.toFixed(2)}</td>
                </tr>
              )}
              {(quote.labor_hours > 0 || quote.labor_rate > 0) && (
                <tr>
                  <td colSpan={3} className="py-2 text-right text-sm text-gray-500">
                    Labor ({quote.labor_hours} hrs &times; ${quote.labor_rate}/hr)
                  </td>
                  <td className="py-2 text-right font-medium">${laborTotal.toFixed(2)}</td>
                </tr>
              )}
              {quote.materials_cost > 0 && (
                <tr>
                  <td colSpan={3} className="py-2 text-right text-sm text-gray-500">Materials</td>
                  <td className="py-2 text-right font-medium">${quote.materials_cost.toFixed(2)}</td>
                </tr>
              )}
              <tr className="border-t-2 border-gray-200">
                <td colSpan={3} className="py-3 text-right font-semibold text-gray-900">Total</td>
                <td className="py-3 text-right font-bold text-lg text-gray-900">${grandTotal.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Notes */}
        {quote.notes && (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
            <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Notes</h2>
            <p className="text-gray-700 text-sm whitespace-pre-wrap">{quote.notes}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-center bg-white rounded-2xl border border-gray-200 p-6">
          <p className="text-sm text-gray-500">
            Created {new Date(quote.created_at).toLocaleDateString()}
            {quote.sent_at && ` · Sent ${new Date(quote.sent_at).toLocaleDateString()}`}
          </p>
          <div className="flex gap-3">
            <a
              href={`/api/quotes/${quote.id}/pdf`}
              className="btn-secondary text-sm !px-4 !py-2 inline-flex items-center"
              target="_blank"
            >
              <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download PDF
            </a>
            <button onClick={() => window.print()} className="btn-secondary text-sm !px-4 !py-2">
              Print
            </button>
            {quote.status === "draft" && (
              <button onClick={sendQuote} disabled={sending} className="btn-primary text-sm !px-6 !py-2 disabled:opacity-50">
                {sending ? "Sending..." : "Send Quote"}
              </button>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
