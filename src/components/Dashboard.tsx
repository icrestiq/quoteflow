import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import Layout from "./Layout";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({ totalQuotes: 0, sentQuotes: 0, acceptedQuotes: 0, responseRate: 0, totalCustomers: 0 });

  useEffect(() => {
    const token = localStorage.getItem("quoteflow_token");
    fetch("/api/stats", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {});
  }, []);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-500">Welcome back, {user?.businessName}</p>
          </div>
          <button onClick={logout} className="btn-secondary text-sm !px-4 !py-2">
            Log Out
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Quotes" value={stats.totalQuotes} color="blue" />
          <StatCard label="Sent" value={stats.sentQuotes} color="brand" />
          <StatCard label="Accepted" value={stats.acceptedQuotes} color="green" />
          <StatCard label="Response Rate" value={`${stats.responseRate}%`} color="purple" />
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
          <div className="w-16 h-16 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Quote Builder Coming Soon</h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            You'll be able to create professional quotes, manage customers, and automate follow-ups right here.
          </p>
        </div>
      </div>
    </Layout>
  );
}

function StatCard({ label, value, color }: { label: string; value: string | number; color: string }) {
  const colors: Record<string, string> = {
    blue: "bg-blue-50 text-blue-700",
    brand: "bg-brand-50 text-brand-700",
    green: "bg-green-50 text-green-700",
    purple: "bg-purple-50 text-purple-700",
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${colors[color]?.split(" ")[1] || "text-gray-900"}`}>{value}</p>
    </div>
  );
}
