const plans = [
  {
    name: "Starter",
    price: 29,
    description: "Perfect for solo contractors getting started.",
    quotes: "50 quotes/month",
    features: [
      "Up to 50 quotes per month",
      "Professional PDF quotes",
      "Email follow-ups",
      "Customer management",
      "Basic dashboard",
    ],
    cta: "Start Free Trial",
    highlighted: false,
  },
  {
    name: "Pro",
    price: 79,
    description: "For growing businesses with steady lead flow.",
    quotes: "200 quotes/month",
    features: [
      "Up to 200 quotes per month",
      "Everything in Starter",
      "SMS follow-ups",
      "Custom quote templates",
      "Advanced analytics",
      "Priority support",
    ],
    cta: "Start Free Trial",
    highlighted: true,
  },
  {
    name: "Unlimited",
    price: 149,
    description: "For established businesses that want it all.",
    quotes: "Unlimited quotes",
    features: [
      "Unlimited quotes",
      "Everything in Pro",
      "White-label PDFs",
      "API access",
      "Team accounts",
      "Dedicated support",
    ],
    cta: "Start Free Trial",
    highlighted: false,
  },
];

export default function Pricing() {
  return (
    <section id="pricing" className="py-24 sm:py-32 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">
            Simple, Transparent Pricing
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            All plans include a 14-day free trial. No credit card required. Cancel anytime.
          </p>
        </div>
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative rounded-2xl p-8 flex flex-col ${
                plan.highlighted
                  ? "bg-brand-600 text-white ring-4 ring-brand-200 scale-105"
                  : "bg-white border border-gray-200 text-gray-900"
              }`}
            >
              {plan.highlighted && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-brand-800 text-white text-sm font-semibold rounded-full">
                  Most Popular
                </div>
              )}
              <h3 className={`text-xl font-bold ${plan.highlighted ? "text-white" : "text-gray-900"}`}>
                {plan.name}
              </h3>
              <p className={`mt-1 text-sm ${plan.highlighted ? "text-brand-100" : "text-gray-500"}`}>
                {plan.description}
              </p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className={`text-4xl font-extrabold ${plan.highlighted ? "text-white" : "text-gray-900"}`}>
                  ${plan.price}
                </span>
                <span className={`text-sm ${plan.highlighted ? "text-brand-100" : "text-gray-500"}`}>/month</span>
              </div>
              <p className={`mt-2 text-sm font-medium ${plan.highlighted ? "text-brand-100" : "text-brand-600"}`}>
                {plan.quotes}
              </p>
              <ul className="mt-8 space-y-3 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <svg
                      className={`w-5 h-5 mt-0.5 flex-shrink-0 ${plan.highlighted ? "text-brand-200" : "text-brand-500"}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span className={`text-sm ${plan.highlighted ? "text-brand-50" : "text-gray-600"}`}>{feature}</span>
                  </li>
                ))}
              </ul>
              <a
                href="#cta"
                className={`mt-8 block text-center py-3 rounded-lg font-semibold text-sm transition-all ${
                  plan.highlighted
                    ? "bg-white text-brand-600 hover:bg-brand-50"
                    : "btn-primary"
                }`}
              >
                {plan.cta}
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
