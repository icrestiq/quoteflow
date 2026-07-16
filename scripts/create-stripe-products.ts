// Script to create Stripe products and prices for QuoteFlow subscription tiers
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

const tiers = [
  { name: "Starter", price: 2900, description: "Up to 50 quotes/month" },
  { name: "Pro", price: 7900, description: "Up to 200 quotes/month" },
  { name: "Unlimited", price: 14900, description: "Unlimited quotes" },
];

for (const tier of tiers) {
  const product = await stripe.products.create({
    name: `QuoteFlow ${tier.name}`,
    description: tier.description,
  });

  const price = await stripe.prices.create({
    product: product.id,
    unit_amount: tier.price,
    currency: "usd",
    recurring: { interval: "month" },
  });

  console.log(`${tier.name}: product=${product.id} price=${price.id}`);
}
