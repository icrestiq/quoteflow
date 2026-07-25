import { useState, useEffect } from "react";
import AppLayout from "./AppLayout";

interface CustomerData {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: string | null;
  created_at: string;
  quotes: {
    id: number;
    service_type: string;
    line_items: { description: string; quantity: number; unitPrice: number }[];
    labor_hours: number;
    labor_rate: number;
    materials_cost: number;
    status: string;
    created_at: string;
    sent_at: string | null;
  }[];
}

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700",
  sent: "bg-blue-100 text-blue-700",
  accepted: "bg-green-100 text-green-700",
  declined: "bg-red-100 text-red-700",
};

export default function CustomerView({ id }: { id: string }) {
  const [customer, setCustomer] = useState<CustomerData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("quoteflow_token");
    fetch(`/api/customers/${id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setCustomer)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full" />
        </div>
      </AppLayout>
    );
  }

  if (!customer) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <p className="text-gray-500">Customer not found.</p>
            <a href="#customers" className="text-brand-600 text-sm font-medium mt-2 inline-block">Back to Customers</a>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <a href="#customers" className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </a>
          <h1 className="text-2xl font-bold text-gray-900">{customer.name}</h1>
        </div>

        {/* Customer Info */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-lg">
                {customer.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{customer.name}</h2>
                {customer.company && <p className="text-sm text-gray-500">{customer.company}</p>}
                <p className="text-sm text-gray-600 mt-1">{customer.email}</p>
                <p className="text-sm text-gray-600">{customer.phone}</p>
              </div>
            </div>
            <a href={`#customers/${customer.id}/edit`} className="btn-secondary text-sm !px-4 !py-2">
              Edit
            </a>
          </div>
        </div>

        {/* Quote History */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Quote History ({customer.quotes.length})
          </h2>
          {customer.quotes.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">No quotes yet for this customer.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left py-2 font-medium text-gray-500">Service</th>
                    <th className="text-right py-2 font-medium text-gray-500">Total</th>
                    <th className="text-center py-2 font-medium text-gray-500">Status</th>
                    <th className="text-right py-2 font-medium text-gray-500">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {customer.quotes.map((q) => {
                    const total = q.line_items.reduce((s, li) => s + li.quantity * li.unitPrice, 0) + q.labor_hours * q.labor_rate + q.materials_cost;
                    return (
                      <tr key={q.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => window.location.hash = `quotes/${q.id}`}>
                        <td className="py-3 font-medium text-gray-900">{q.service_type}</td>
                        <td className="py-3 text-right text-gray-900 font-medium">${total.toFixed(2)}</td>
                        <td className="py-3 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[q.status]}`}>
                            {q.status.charAt(0).toUpperCase() + q.status.slice(1)}
                          </span>
                        </td>
                        <td className="py-3 text-right text-gray-500">{new Date(q.created_at).toLocaleDateString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
