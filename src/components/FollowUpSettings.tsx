import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function FollowUpSettings() {
  const { user, updateOnboarding } = useAuth();
  const [emailFollowups, setEmailFollowups] = useState(user?.emailFollowups ?? true);
  const [smsFollowups, setSmsFollowups] = useState(user?.smsFollowups ?? false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    await updateOnboarding({ emailFollowups, smsFollowups });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <a href="#followups" className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </a>
          <h1 className="text-2xl font-bold text-gray-900">Follow-up Settings</h1>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-6">
          <p className="text-sm text-gray-500">
            Follow-ups are automatically scheduled when you send a quote. Configure which channels to use below.
          </p>

          <div>
            <h3 className="text-sm font-medium text-gray-900 mb-3">Automatic Follow-up Schedule</h3>
            <p className="text-xs text-gray-500 mb-3">
              When a quote is sent, follow-ups are scheduled at <strong>3 days</strong> and <strong>7 days</strong> after sending.
            </p>
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50">
              <input type="checkbox" checked={emailFollowups} onChange={(e) => setEmailFollowups(e.target.checked)}
                className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500" />
              <div>
                <span className="text-sm font-medium text-gray-900">Email Follow-ups</span>
                <p className="text-xs text-gray-500">Send automated email reminders to customers</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50">
              <input type="checkbox" checked={smsFollowups} onChange={(e) => setSmsFollowups(e.target.checked)}
                className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500" />
              <div>
                <span className="text-sm font-medium text-gray-900">SMS Follow-ups</span>
                <p className="text-xs text-gray-500">Send text reminders to customers ($0.05/msg for SMS credits)</p>
              </div>
            </label>
          </div>

          <button onClick={handleSave} className="btn-primary w-full py-2.5">
            {saved ? "✓ Saved" : "Save Settings"}
          </button>
        </div>
      </div>
    </div>
  );
}
