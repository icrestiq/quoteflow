import Stripe from "stripe";

const STRIPE_SECRET = process.env.STRIPE_SECRET_KEY!;

export const stripe = new Stripe(STRIPE_SECRET);

export const PLANS: Record<string, { name: string; priceId: string; price: number; limit: number }> = {
  starter: {
    name: "Starter",
    priceId: "price_1TtsUEBhEghNkTanJ4ssz0ch",
    price: 29,
    limit: 50,
  },
  pro: {
    name: "Pro",
    priceId: "price_1TtsUEBhEghNkTanDfexoj7O",
    price: 79,
    limit: 200,
  },
  unlimited: {
    name: "Unlimited",
    priceId: "price_1TtsUEBhEghNkTanFIkjjAbI",
    price: 149,
    limit: Infinity,
  },
};

export function getPlanByPriceId(priceId: string) {
  return Object.entries(PLANS).find(([, plan]) => plan.priceId === priceId)?.[1] ?? null;
}
