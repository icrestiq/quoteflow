import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import Layout from "./Layout";

interface Stats {
  totalQuotes: number;
  sentQuotes: number;
  acceptedQuotes: number;
  declinedQuotes: number;
  draftQuotes: number;
  responseRate: number;
  totalCustomers: number;
  quotesThisWeek: number;
  customersThisWeek: number;
  weeklyActivity: { week: string; count: number }[];
  recentQuotes: { id: number; customer_name: string; service_type: string; status: string; created_at: string; total: number }[];
}

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700",
  sent: "bg-blue-100 text-blue-700",
  accepted: "bg-green-100 text-green-700",
  declined: "bg-red-100 text-red-700",
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [subscription, setSubscription] = useState<any>(null);

  useEffect(() => {
    const token = localStorage.getItem("quoteflow_token");
    fetch("/api/stats", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {});
    fetch("/api/stripe/subscription", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setSubscription(d.subscription))
      .catch(() => {});
  }, []);

  if (!stats) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center">
          <div className="animate-spin w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full mx-auto" />
        </div>
      </Layout>
    );
  }

  const maxWeekCount = Math.max(1, ...stats.weeklyActivity.map((w) => w.count));

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-500">
              Welcome back, {user?.businessName}
              {subscription ? (
                <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                  subscription.status === "active" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                }`}>
                  {subscription.plan_name}
                  {subscription.status !== "active" && ` (${subscription.status})`}
                </span>
              ) : (
                <a href="#subscription" className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-700 hover:bg-indigo-200">
                  Choose Plan →
                </a>
              )}
            </p>
          </div>
          <div className="flex gap-3">
            <a href="#quotes/new" className="btn-primary text-sm !px-4 !py-2">
              <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              New Quote
            </a>
            <a href="#customers/new" className="btn-secondary text-sm !px-4 !py-2">
              <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Add Customer
            </a>
            <button onClick={logout} className="text-sm text-gray-400 hover:text-gray-600 px-3">
              Log Out
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
          <StatCard label="Total Quotes" value={stats.totalQuotes} sub={`${stats.quotesThisWeek} this week`} color="blue" />
          <StatCard label="Draft" value={stats.draftQuotes} color="gray" />
          <StatCard label="Sent" value={stats.sentQuotes} color="brand" />
          <StatCard label="Accepted" value={stats.acceptedQuotes} color="green" />
          <StatCard label="Response Rate" value={`${stats.responseRate}%`} color="purple" />
          <StatCard label="Customers" value={stats.totalCustomers} sub={`${stats.customersThisWeek} new`} color="amber" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Weekly Activity Chart */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Quote Activity (6 Weeks)</h2>
            <div className="flex items-end gap-3 h-40">
              {stats.weeklyActivity.map((w) => (
                <div key={w.week} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs font-medium text-gray-700">{w.count}</span>
                  <div
                    className="w-full bg-brand-500 rounded-t-md transition-all min-h-[4px]"
                    style={{ height: `${(w.count / maxWeekCount) * 100}%` }}
                  />
                  <span className="text-[10px] text-gray-400 whitespace-nowrap">{w.week}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Quotes */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Quotes</h2>
            {stats.recentQuotes.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">No quotes yet.</p>
            ) : (
              <div className="space-y-3">
                {stats.recentQuotes.slice(0, 5).map((q) => (
                  <a
                    key={q.id}
                    href={`#quotes/${q.id}`}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{q.customer_name}</p>
                      <p className="text-xs text-gray-500">{q.service_type}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-sm font-medium text-gray-900">${q.total.toFixed(2)}</span>
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[q.status]}`}>
                        {q.status.charAt(0).toUpperCase() + q.status.slice(1)}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            )}
            {stats.recentQuotes.length > 0 && (
              <a href="#quotes" className="block text-center text-sm text-brand-600 font-medium mt-4 hover:text-brand-700">
                View all quotes →
              </a>
            )}
          </div>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          <a href="#quotes" className="block bg-white rounded-2xl border border-gray-200 p-5 hover:border-brand-200 hover:shadow-md transition-all group">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                </svg>
              </div>
              <span className="text-sm font-semibold text-gray-900 group-hover:text-brand-700">All Quotes</span>
            </div>
          </a>
          <a href="#customers" className="block bg-white rounded-2xl border border-gray-200 p-5 hover:border-purple-200 hover:shadow-md transition-all group">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                </svg>
              </div>
              <span className="text-sm font-semibold text-gray-900 group-hover:text-purple-700">Customers</span>
            </div>
          </a>
          <a href="#quotes/new" className="block bg-white rounded-2xl border border-gray-200 p-5 hover:border-green-200 hover:shadow-md transition-all group">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <span className="text-sm font-semibold text-gray-900 group-hover:text-green-700">New Quote</span>
            </div>
          </a>

          <a href="#followups" className="block bg-white rounded-2xl border border-gray-200 p-6 hover:border-amber-200 hover:shadow-md transition-all group">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-100 transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Follow-ups</h3>
                <p className="text-sm text-gray-500">Track automated customer follow-ups</p>
              </div>
              <svg className="w-5 h-5 text-gray-400 ml-auto group-hover:text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </a>
        </div>
      </div>
    </Layout>
  );
}

function StatCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color: string }) {
  const colors: Record<string, { bg: string; text: string }> = {
    blue: { bg: "bg-blue-50", text: "text-blue-700" },
    brand: { bg: "bg-brand-50", text: "text-brand-700" },
    green: { bg: "bg-green-50", text: "text-green-700" },
    purple: { bg: "bg-purple-50", text: "text-purple-700" },
    gray: { bg: "bg-gray-50", text: "text-gray-700" },
    amber: { bg: "bg-amber-50", text: "text-amber-700" },
  };
  const c = colors[color] || colors.blue;
  return (
    <div className={`${c.bg} rounded-xl p-4`}>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${c.text}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}
