import { useState, useEffect } from "react";
import AppLayout from "./AppLayout";

interface FollowUp {
  id: number;
  quote_id: number;
  type: string;
  sent_at: string;
  responded_at: string | null;
  response: string | null;
  customer_name: string;
  service_type: string;
  quote_status: string;
}

export default function FollowUpList() {
  const [followups, setFollowups] = useState<FollowUp[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("quoteflow_token");
    fetch("/api/followups", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setFollowups)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function markResponded(id: number) {
    const token = localStorage.getItem("quoteflow_token");
    await fetch(`/api/followups/${id}/respond`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ response: "Customer responded" }),
    });
    setFollowups((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, responded_at: new Date().toISOString(), response: "Customer responded" } : f
      )
    );
  }

  const pending = followups.filter((f) => !f.responded_at && new Date(f.sent_at) <= new Date());
  const upcoming = followups.filter((f) => !f.responded_at && new Date(f.sent_at) > new Date());
  const completed = followups.filter((f) => f.responded_at);

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Follow-ups</h1>
            <p className="text-sm text-gray-500">{followups.length} total follow-ups</p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full mx-auto" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Pending — due now or overdue */}
            {pending.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-red-700 mb-3">
                  <span className="inline-flex items-center gap-2">
                    <span className="w-2 h-2 bg-red-500 rounded-full" />
                    Due Now ({pending.length})
                  </span>
                </h2>
                <div className="space-y-2">
                  {pending.map((f) => (
                    <FollowUpCard key={f.id} f={f} onRespond={markResponded} />
                  ))}
                </div>
              </div>
            )}

            {/* Upcoming */}
            {upcoming.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-blue-700 mb-3">
                  <span className="inline-flex items-center gap-2">
                    <span className="w-2 h-2 bg-blue-500 rounded-full" />
                    Upcoming ({upcoming.length})
                  </span>
                </h2>
                <div className="space-y-2">
                  {upcoming.map((f) => (
                    <FollowUpCard key={f.id} f={f} />
                  ))}
                </div>
              </div>
            )}

            {/* Completed */}
            {completed.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-green-700 mb-3">
                  <span className="inline-flex items-center gap-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full" />
                    Completed ({completed.length})
                  </span>
                </h2>
                <div className="space-y-2">
                  {completed.map((f) => (
                    <FollowUpCard key={f.id} f={f} />
                  ))}
                </div>
              </div>
            )}

            {followups.length === 0 && (
              <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
                <div className="w-16 h-16 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                  </svg>
                </div>
                <h2 className="text-lg font-semibold text-gray-900 mb-2">No follow-ups yet</h2>
                <p className="text-sm text-gray-500">Follow-ups are automatically scheduled when you send a quote.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function FollowUpCard({ f, onRespond }: { f: FollowUp; onRespond?: (id: number) => void }) {
  const isDue = !f.responded_at && new Date(f.sent_at) <= new Date();
  return (
    <div className={`bg-white rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${isDue ? "border-red-200 bg-red-50/30" : f.responded_at ? "border-gray-200" : "border-gray-200"}`}>
      <div className="flex items-start gap-3">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${f.type === "email" ? "bg-blue-100 text-blue-600" : "bg-green-100 text-green-600"}`}>
          {f.type === "email" ? (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3" />
            </svg>
          )}
        </div>
        <div>
          <p className="text-sm font-medium text-gray-900">
            {f.customer_name} — <span className="text-gray-500">{f.service_type}</span>
          </p>
          <p className="text-xs text-gray-500">
            {f.type === "email" ? "Email" : "SMS"} follow-up
            {f.responded_at
              ? ` · Responded ${new Date(f.responded_at).toLocaleDateString()}`
              : ` · ${new Date(f.sent_at) <= new Date() ? "Due " : "Scheduled "}${new Date(f.sent_at).toLocaleDateString()}`}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <a href={`#quotes/${f.quote_id}`} className="text-xs text-brand-600 hover:text-brand-700 font-medium">
          View Quote
        </a>
        {isDue && onRespond && (
          <button onClick={() => onRespond(f.id)} className="btn-primary text-xs !px-3 !py-1.5">
            Mark Done
          </button>
        )}
        {f.responded_at && (
          <span className="text-xs text-green-600 font-medium">✓ Done</span>
        )}
      </div>
    </div>
  );
}
