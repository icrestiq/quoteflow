export default function CTA() {
  return (
    <section id="cta" className="py-24 sm:py-32 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2 blur-3xl" />
          </div>
          <div className="relative px-6 py-16 sm:px-16 sm:py-24 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Ready to Speed Up Your Quoting?
            </h2>
            <p className="mt-4 text-lg text-brand-100 max-w-2xl mx-auto">
              Join hundreds of home-service businesses already using QuoteFlow to generate quotes faster and win more jobs. Start your free 14-day trial today.
            </p>
            <form
              className="mt-10 flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
              onSubmit={(e) => {
                e.preventDefault();
                const email = (e.target as HTMLFormElement).email.value;
                window.location.href = `/signup?email=${encodeURIComponent(email)}`;
              }}
            >
              <input
                type="email"
                name="email"
                placeholder="Enter your work email"
                required
                className="flex-1 px-4 py-3 rounded-lg text-gray-900 placeholder-gray-400 border-0 focus:ring-2 focus:ring-brand-300 focus:outline-none text-sm"
              />
              <button type="submit" className="btn-primary bg-white !text-brand-700 hover:!bg-brand-50 !px-8 whitespace-nowrap">
                Get Started Free
              </button>
            </form>
            <p className="mt-4 text-sm text-brand-200">No credit card required &middot; 14-day free trial &middot; Cancel anytime</p>
          </div>
        </div>
      </div>
    </section>
  );
}
