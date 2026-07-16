import { useState, useEffect } from "react";
import AppLayout from "./AppLayout";

interface Quote {
  id: number;
  customer_id: number;
  customer_name: string;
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

export default function QuoteList() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("quoteflow_token");
    fetch("/api/quotes", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setQuotes)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function calcTotal(q: Quote) {
    const items = q.line_items.reduce((sum, li) => sum + li.quantity * li.unitPrice, 0);
    return items + q.labor_hours * q.labor_rate + q.materials_cost;
  }

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quotes</h1>
            <p className="text-sm text-gray-500">{quotes.length} quote{quotes.length !== 1 ? "s" : ""}</p>
          </div>
          <a href="#quotes/new" className="btn-primary text-sm !px-4 !py-2">
            <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Quote
          </a>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full mx-auto" />
          </div>
        ) : quotes.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
            <div className="w-16 h-16 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">No quotes yet</h2>
            <p className="text-sm text-gray-500 mb-6">Create your first quote to get started.</p>
            <a href="#quotes/new" className="btn-primary px-6 py-2.5">Create Your First Quote</a>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="text-left px-6 py-3 font-medium text-gray-500">Customer</th>
                    <th className="text-left px-6 py-3 font-medium text-gray-500">Service</th>
                    <th className="text-right px-6 py-3 font-medium text-gray-500">Total</th>
                    <th className="text-center px-6 py-3 font-medium text-gray-500">Status</th>
                    <th className="text-right px-6 py-3 font-medium text-gray-500">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {quotes.map((q) => (
                    <tr key={q.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => window.location.hash = `quotes/${q.id}`}>
                      <td className="px-6 py-4 font-medium text-gray-900">{q.customer_name}</td>
                      <td className="px-6 py-4 text-gray-600">{q.service_type}</td>
                      <td className="px-6 py-4 text-right font-medium text-gray-900">${calcTotal(q).toFixed(2)}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[q.status] || STATUS_COLORS.draft}`}>
                          {q.status.charAt(0).toUpperCase() + q.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-gray-500">{new Date(q.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
