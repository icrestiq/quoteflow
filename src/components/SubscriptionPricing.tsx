import { useState, useEffect } from "react";
import AppLayout from "./AppLayout";

const TOKEN_KEY = "quoteflow_token";
const getToken = () => localStorage.getItem(TOKEN_KEY);

const PLANS = [
  {
    key: "starter",
    name: "Starter",
    price: "$29",
    period: "/month",
    limit: "Up to 50 quotes/month",
    features: ["Quote builder", "Customer management", "Email follow-ups", "Basic dashboard"],
    popular: false,
  },
  {
    key: "pro",
    name: "Pro",
    price: "$79",
    period: "/month",
    limit: "Up to 200 quotes/month",
    features: ["Everything in Starter", "SMS follow-ups", "Advanced analytics", "Priority support"],
    popular: true,
  },
  {
    key: "unlimited",
    name: "Unlimited",
    price: "$149",
    period: "/month",
    limit: "Unlimited quotes",
    features: ["Everything in Pro", "White-label quotes", "API access", "Dedicated account manager"],
    popular: false,
  },
];

export default function SubscriptionPricing() {
  const [loading, setLoading] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSubscription();
  }, []);

  const fetchSubscription = async () => {
    try {
      const token = getToken();
      const res = await fetch("/api/stripe/subscription", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setSubscription(data.subscription);
    } catch {}
  };

  const handleSubscribe = async (planKey: string) => {
    setLoading(planKey);
    setError("");
    try {
      const token = getToken();
      const res = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ plan: planKey }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || "Failed to start checkout");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(null);
    }
  };

  const currentPlan = subscription?.plan_name?.toLowerCase();
  const isActive = subscription?.status === "active";

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Choose Your Plan</h1>
          <p className="text-gray-500">Professional quotes, automated follow-ups — pick the plan that fits your business.</p>
          {subscription && (
            <div className="mt-4 inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              <span className="text-sm font-medium">
                Current plan: <strong>{subscription.plan_name}</strong>
                {isActive ? " (Active)" : ` (${subscription.status})`}
              </span>
            </div>
          )}
        </div>

        {error && (
          <div className="max-w-md mx-auto mb-6 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm text-center">
            {error}
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-6">
          {PLANS.map((plan) => {
            const isCurrent = currentPlan === plan.key;
            return (
              <div
                key={plan.key}
                className={`relative bg-white rounded-xl border-2 p-6 flex flex-col ${
                  plan.popular
                    ? "border-indigo-500 shadow-lg shadow-indigo-100"
                    : "border-gray-200"
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-500 text-white text-xs font-semibold px-3 py-1 rounded-full">
                    Most Popular
                  </div>
                )}
                <h3 className="text-lg font-semibold text-gray-900">{plan.name}</h3>
                <div className="mt-3 mb-4">
                  <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                  <span className="text-gray-500">{plan.period}</span>
                </div>
                <p className="text-sm text-gray-500 mb-4">{plan.limit}</p>
                <ul className="space-y-2 mb-6 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-gray-600">
                      <svg className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => handleSubscribe(plan.key)}
                  disabled={loading !== null || isCurrent}
                  className={`w-full py-2.5 px-4 rounded-lg font-medium text-sm transition ${
                    isCurrent
                      ? "bg-gray-100 text-gray-400 cursor-default"
                      : plan.popular
                      ? "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {loading === plan.key
                    ? "Redirecting..."
                    : isCurrent
                    ? "Current Plan"
                    : `Choose ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
