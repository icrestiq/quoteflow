import { Hono } from "hono";
import { serveStatic } from "hono/bun";
import { getDb } from "./db";
import {
  hashPassword,
  verifyPassword,
  createSession,
  deleteSession,
  getSession,
  updateUser,
  authMiddleware,
} from "./auth";
import { stripe, PLANS, getPlanByPriceId } from "./stripe-helper";

const app = new Hono();
const isProd = process.env.NODE_ENV === "production";

// Initialize database on start
getDb();

// --- Public API routes ---

app.get("/api/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Sign up
app.post("/api/auth/signup", async (c) => {
  const body = await c.req.json<{
    email: string;
    password: string;
    businessName: string;
    phone: string;
  }>();

  if (!body.email || !body.password || !body.businessName || !body.phone) {
    return c.json({ error: "All fields are required" }, 400);
  }

  if (body.password.length < 8) {
    return c.json({ error: "Password must be at least 8 characters" }, 400);
  }

  const db = getDb();

  // Check if email already exists
  const existing = db.query("SELECT id FROM users WHERE email = ?").get(body.email);
  if (existing) {
    return c.json({ error: "An account with this email already exists" }, 409);
  }

  const passwordHash = hashPassword(body.password);
  const result = db.run(
    "INSERT INTO users (email, password_hash, business_name, phone) VALUES (?, ?, ?, ?)",
    [body.email, passwordHash, body.businessName, body.phone]
  );

  const userId = result.lastInsertRowid as number;
  const sessionId = createSession(userId);

  return c.json({
    token: sessionId,
    user: {
      id: userId,
      email: body.email,
      businessName: body.businessName,
      phone: body.phone,
      onboardingComplete: false,
      emailFollowups: true,
      smsFollowups: false,
    },
  }, 201);
});

// Login
app.post("/api/auth/login", async (c) => {
  const body = await c.req.json<{ email: string; password: string }>();

  if (!body.email || !body.password) {
    return c.json({ error: "Email and password are required" }, 400);
  }

  const db = getDb();
  const user = db
    .query("SELECT id, email, password_hash, business_name, phone, logo, onboarding_complete, email_followups, sms_followups FROM users WHERE email = ?")
    .get(body.email) as {
    id: number;
    email: string;
    password_hash: string;
    business_name: string;
    phone: string;
    logo: string | null;
    onboarding_complete: number;
    email_followups: number;
    sms_followups: number;
  } | null;

  if (!user || !verifyPassword(body.password, user.password_hash)) {
    return c.json({ error: "Invalid email or password" }, 401);
  }

  const sessionId = createSession(user.id);

  return c.json({
    token: sessionId,
    user: {
      id: user.id,
      email: user.email,
      businessName: user.business_name,
      phone: user.phone,
      logo: user.logo,
      onboardingComplete: user.onboarding_complete === 1,
      emailFollowups: user.email_followups === 1,
      smsFollowups: user.sms_followups === 1,
    },
  });
});

// --- Protected API routes ---

// Get current user
app.get("/api/auth/me", authMiddleware, (c) => {
  const session = c.get("session");
  return c.json({
    id: session.user_id,
    email: session.email,
    businessName: session.business_name,
    phone: session.phone,
    logo: session.logo,
    onboardingComplete: session.onboarding_complete === 1,
    emailFollowups: session.email_followups === 1,
    smsFollowups: session.sms_followups === 1,
  });
});

// Logout
app.post("/api/auth/logout", authMiddleware, (c) => {
  const session = c.get("session");
  deleteSession(session.id);
  return c.json({ ok: true });
});

// Update onboarding
app.post("/api/auth/onboarding", authMiddleware, async (c) => {
  const body = await c.req.json<{
    businessName?: string;
    logo?: string;
    emailFollowups?: boolean;
    smsFollowups?: boolean;
  }>();

  const userId = c.get("userId");
  const user = updateUser(userId, {
    ...body,
    onboardingComplete: true,
  });

  if (!user) {
    return c.json({ error: "User not found" }, 404);
  }

  return c.json({
    id: user.id,
    email: user.email,
    businessName: user.business_name,
    phone: user.phone,
    logo: user.logo,
    onboardingComplete: user.onboarding_complete === 1,
    emailFollowups: user.email_followups === 1,
    smsFollowups: user.sms_followups === 1,
  });
});

// Dashboard stats (protected)
app.get("/api/stats", authMiddleware, (c) => {
  const db = getDb();

  const totalQuotes = db.query("SELECT COUNT(*) as count FROM quotes").get() as { count: number };
  const sentQuotes = db.query("SELECT COUNT(*) as count FROM quotes WHERE status = 'sent'").get() as { count: number };
  const acceptedQuotes = db.query("SELECT COUNT(*) as count FROM quotes WHERE status = 'accepted'").get() as { count: number };
  const declinedQuotes = db.query("SELECT COUNT(*) as count FROM quotes WHERE status = 'declined'").get() as { count: number };
  const draftQuotes = db.query("SELECT COUNT(*) as count FROM quotes WHERE status = 'draft'").get() as { count: number };
  const totalCustomers = db.query("SELECT COUNT(*) as count FROM customers").get() as { count: number };
  const quotesThisWeek = db.query(
    "SELECT COUNT(*) as count FROM quotes WHERE created_at >= datetime('now', '-7 days')"
  ).get() as { count: number };
  const customersThisWeek = db.query(
    "SELECT COUNT(*) as count FROM customers WHERE created_at >= datetime('now', '-7 days')"
  ).get() as { count: number };

  // Weekly activity for chart (last 6 weeks)
  const weeklyActivity: { week: string; count: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const row = db.query(
      `SELECT COUNT(*) as count FROM quotes WHERE created_at >= datetime('now', '-${i * 7 + 7} days') AND created_at < datetime('now', '-${i * 7} days')`
    ).get() as { count: number };
    const d = new Date();
    d.setDate(d.getDate() - i * 7);
    weeklyActivity.push({
      week: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      count: row.count,
    });
  }

  // Recent quotes (last 10)
  const recentQuotes = db.query(`
    SELECT q.id, c.name as customer_name, q.service_type, q.status, q.created_at,
           q.labor_hours, q.labor_rate, q.materials_cost, q.line_items
    FROM quotes q
    JOIN customers c ON c.id = q.customer_id
    ORDER BY q.created_at DESC LIMIT 10
  `).all().map((q: any) => {
    const items = JSON.parse(q.line_items || "[]");
    const total = items.reduce((s: number, li: any) => s + li.quantity * li.unitPrice, 0)
      + q.labor_hours * q.labor_rate + q.materials_cost;
    return { id: q.id, customer_name: q.customer_name, service_type: q.service_type, status: q.status, created_at: q.created_at, total };
  });

  return c.json({
    totalQuotes: totalQuotes.count,
    sentQuotes: sentQuotes.count,
    acceptedQuotes: acceptedQuotes.count,
    declinedQuotes: declinedQuotes.count,
    draftQuotes: draftQuotes.count,
    responseRate: sentQuotes.count > 0 ? Math.round((acceptedQuotes.count / sentQuotes.count) * 100) : 0,
    totalCustomers: totalCustomers.count,
    quotesThisWeek: quotesThisWeek.count,
    customersThisWeek: customersThisWeek.count,
    weeklyActivity,
    recentQuotes,
  });
});

// --- Customers (protected) ---

app.get("/api/customers", authMiddleware, (c) => {
  const db = getDb();
  const customers = db.query("SELECT id, name, email, phone, company, created_at FROM customers ORDER BY name").all();
  return c.json(customers);
});

app.post("/api/customers", authMiddleware, async (c) => {
  const body = await c.req.json<{ name: string; email: string; phone: string; company?: string }>();
  if (!body.name || !body.email || !body.phone) {
    return c.json({ error: "Name, email, and phone are required" }, 400);
  }
  const db = getDb();
  const result = db.run("INSERT INTO customers (name, email, phone, company) VALUES (?, ?, ?, ?)", [
    body.name, body.email, body.phone, body.company || null,
  ]);
  const customer = db.query("SELECT id, name, email, phone, company, created_at FROM customers WHERE id = ?").get(result.lastInsertRowid);
  return c.json(customer, 201);
});

app.get("/api/customers/:id", authMiddleware, (c) => {
  const db = getDb();
  const customer = db.query("SELECT id, name, email, phone, company, created_at FROM customers WHERE id = ?").get(c.req.param("id")) as any;
  if (!customer) return c.json({ error: "Customer not found" }, 404);
  const quotes = db.query(`
    SELECT id, service_type, line_items, labor_hours, labor_rate, materials_cost, status, created_at, sent_at
    FROM quotes WHERE customer_id = ? ORDER BY created_at DESC
  `).all(c.req.param("id"));
  return c.json({
    ...customer,
    quotes: (quotes as any[]).map((q: any) => ({ ...q, line_items: JSON.parse(q.line_items || "[]") })),
  });
});

app.patch("/api/customers/:id", authMiddleware, async (c) => {
  const body = await c.req.json<{ name?: string; email?: string; phone?: string; company?: string }>();
  const db = getDb();
  const existing = db.query("SELECT id FROM customers WHERE id = ?").get(c.req.param("id"));
  if (!existing) return c.json({ error: "Customer not found" }, 404);
  const fields: string[] = [];
  const values: (string | number)[] = [];
  if (body.name !== undefined) { fields.push("name = ?"); values.push(body.name); }
  if (body.email !== undefined) { fields.push("email = ?"); values.push(body.email); }
  if (body.phone !== undefined) { fields.push("phone = ?"); values.push(body.phone); }
  if (body.company !== undefined) { fields.push("company = ?"); values.push(body.company); }
  if (fields.length > 0) {
    values.push(c.req.param("id") as any);
    db.run(`UPDATE customers SET ${fields.join(", ")} WHERE id = ?`, values);
  }
  const customer = db.query("SELECT id, name, email, phone, company, created_at FROM customers WHERE id = ?").get(c.req.param("id"));
  return c.json(customer);
});

app.delete("/api/customers/:id", authMiddleware, (c) => {
  const db = getDb();
  const existing = db.query("SELECT id FROM customers WHERE id = ?").get(c.req.param("id"));
  if (!existing) return c.json({ error: "Customer not found" }, 404);
  db.run("DELETE FROM customers WHERE id = ?", [c.req.param("id")]);
  return c.json({ ok: true });
});

// --- Quotes (protected) ---

app.get("/api/quotes", authMiddleware, (c) => {
  const db = getDb();
  const quotes = db.query(`
    SELECT q.id, q.customer_id, c.name as customer_name, q.service_type, q.line_items,
           q.labor_hours, q.labor_rate, q.materials_cost, q.notes, q.status,
           q.created_at, q.sent_at, q.responded_at
    FROM quotes q
    JOIN customers c ON c.id = q.customer_id
    ORDER BY q.created_at DESC
  `).all();
  return c.json(quotes.map((q: any) => ({
    ...q,
    line_items: JSON.parse(q.line_items || "[]"),
  })));
});

app.post("/api/quotes", authMiddleware, async (c) => {
  const body = await c.req.json<{
    customerId: number;
    serviceType: string;
    lineItems: { description: string; quantity: number; unitPrice: number }[];
    laborHours: number;
    laborRate: number;
    materialsCost: number;
    notes: string;
  }>();

  if (!body.customerId || !body.serviceType) {
    return c.json({ error: "Customer and service type are required" }, 400);
  }

  const db = getDb();
  const result = db.run(
    "INSERT INTO quotes (customer_id, service_type, line_items, labor_hours, labor_rate, materials_cost, notes) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [body.customerId, body.serviceType, JSON.stringify(body.lineItems || []), body.laborHours || 0, body.laborRate || 0, body.materialsCost || 0, body.notes || ""]
  );

  const quote = db.query(`
    SELECT q.id, q.customer_id, c.name as customer_name, q.service_type, q.line_items,
           q.labor_hours, q.labor_rate, q.materials_cost, q.notes, q.status,
           q.created_at, q.sent_at, q.responded_at
    FROM quotes q
    JOIN customers c ON c.id = q.customer_id
    WHERE q.id = ?
  `).get(result.lastInsertRowid) as any;

  return c.json({ ...quote, line_items: JSON.parse(quote.line_items || "[]") }, 201);
});

app.get("/api/quotes/:id", authMiddleware, (c) => {
  const db = getDb();
  const quote = db.query(`
    SELECT q.id, q.customer_id, c.name as customer_name, c.email as customer_email, c.phone as customer_phone,
           q.service_type, q.line_items, q.labor_hours, q.labor_rate, q.materials_cost,
           q.notes, q.status, q.created_at, q.sent_at, q.responded_at
    FROM quotes q
    JOIN customers c ON c.id = q.customer_id
    WHERE q.id = ?
  `).get(c.req.param("id")) as any;

  if (!quote) return c.json({ error: "Quote not found" }, 404);
  return c.json({ ...quote, line_items: JSON.parse(quote.line_items || "[]") });
});

app.patch("/api/quotes/:id/status", authMiddleware, async (c) => {
  const body = await c.req.json<{ status: string }>();
  if (!["draft", "sent", "accepted", "declined"].includes(body.status)) {
    return c.json({ error: "Invalid status" }, 400);
  }

  const db = getDb();
  const now = new Date().toISOString();
  const sentAt = body.status === "sent" ? now : null;
  const respondedAt = ["accepted", "declined"].includes(body.status) ? now : null;

  db.run("UPDATE quotes SET status = ?, sent_at = COALESCE(?, sent_at), responded_at = COALESCE(?, responded_at) WHERE id = ?", [
    body.status, sentAt, respondedAt, c.req.param("id"),
  ]);

  // Auto-schedule follow-ups when status becomes "sent"
  if (body.status === "sent") {
    const intervals = [3, 7]; // days: 3-day and 7-day follow-ups
    for (const days of intervals) {
      db.run("INSERT INTO follow_ups (quote_id, type, sent_at) VALUES (?, 'email', datetime('now', ?))", [
        c.req.param("id"), `+${days} days`,
      ]);
    }
  }

  return c.json({ ok: true, status: body.status });
});

// --- Follow-ups (protected) ---

app.get("/api/followups", authMiddleware, (c) => {
  const db = getDb();
  const followups = db.query(`
    SELECT f.id, f.quote_id, f.type, f.sent_at, f.responded_at, f.response,
           c.name as customer_name, q.service_type, q.status as quote_status
    FROM follow_ups f
    JOIN quotes q ON q.id = f.quote_id
    JOIN customers c ON c.id = q.customer_id
    ORDER BY f.sent_at ASC
  `).all();
  return c.json(followups);
});

app.get("/api/followups/quote/:quoteId", authMiddleware, (c) => {
  const db = getDb();
  const followups = db.query(
    "SELECT id, quote_id, type, sent_at, responded_at, response FROM follow_ups WHERE quote_id = ? ORDER BY sent_at ASC",
  ).all(c.req.param("quoteId"));
  return c.json(followups);
});

app.post("/api/followups", authMiddleware, async (c) => {
  const body = await c.req.json<{ quoteId: number; type: string; daysFromNow: number }>();
  if (!body.quoteId || !body.type) {
    return c.json({ error: "Quote ID and type are required" }, 400);
  }
  const db = getDb();
  const days = body.daysFromNow || 1;
  const result = db.run(
    "INSERT INTO follow_ups (quote_id, type, sent_at) VALUES (?, ?, datetime('now', ?))",
    [body.quoteId, body.type, `+${days} days`]
  );
  const followup = db.query("SELECT id, quote_id, type, sent_at, responded_at, response FROM follow_ups WHERE id = ?").get(result.lastInsertRowid);
  return c.json(followup, 201);
});

app.patch("/api/followups/:id/respond", authMiddleware, async (c) => {
  const body = await c.req.json<{ response?: string }>();
  const db = getDb();
  db.run("UPDATE follow_ups SET responded_at = datetime('now'), response = ? WHERE id = ?", [
    body.response || "Responded", c.req.param("id"),
  ]);
  const followup = db.query("SELECT id, quote_id, type, sent_at, responded_at, response FROM follow_ups WHERE id = ?").get(c.req.param("id"));
  return c.json(followup);
});

// --- Stripe Subscriptions ---

const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || "whsec_test";

// Create checkout session (protected)
app.post("/api/stripe/create-checkout", authMiddleware, async (c) => {
  const authSession = c.get("session");
  const body = await c.req.json<{ plan: string }>();
  const plan = PLANS[body.plan];
  if (!plan) return c.json({ error: "Invalid plan" }, 400);

  const db = getDb();
  const userId = authSession.user_id;

  // Get or create Stripe customer
  const customerRow = db.query("SELECT stripe_customer_id FROM subscriptions WHERE user_id = ?").get(userId) as any;
  let customerId: string;

  if (customerRow?.stripe_customer_id) {
    customerId = customerRow.stripe_customer_id;
  } else {
    const customer = await stripe.customers.create({
      email: authSession.email,
      metadata: { userId: String(userId) },
    });
    customerId = customer.id;
  }

  const checkoutSession = await stripe.checkout.sessions.create({
    customer: customerId,
    line_items: [{ price: plan.priceId, quantity: 1 }],
    mode: "subscription",
    success_url: `${c.req.header("origin") || ""}/#subscription?success=true`,
    cancel_url: `${c.req.header("origin") || ""}/#subscription`,
    metadata: { userId: String(userId), plan: body.plan },
  });

  return c.json({ url: checkoutSession.url });
});

// Webhook (public — Stripe calls this)
app.post("/api/stripe/webhook", async (c) => {
  const signature = c.req.header("stripe-signature");
  const body = await c.req.text();

  let event: any;
  try {
    event = stripe.webhooks.constructEvent(body, signature!, WEBHOOK_SECRET);
  } catch {
    return c.json({ error: "Invalid signature" }, 400);
  }

  const db = getDb();

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const userId = Number(session.metadata.userId);
    const planKey = session.metadata.plan;
    const plan = PLANS[planKey];

    if (plan && session.subscription) {
      const subscription = await stripe.subscriptions.retrieve(session.subscription as string);
      const existing = db.query("SELECT id FROM subscriptions WHERE user_id = ?").get(userId) as any;
      if (existing) {
        db.run(
          "UPDATE subscriptions SET stripe_subscription_id = ?, stripe_price_id = ?, plan_name = ?, status = ?, current_period_end = ? WHERE user_id = ?",
          [session.subscription, plan.priceId, plan.name, "active",
           new Date(subscription.current_period_end * 1000).toISOString(), userId]
        );
      } else {
        db.run(
          "INSERT INTO subscriptions (user_id, stripe_subscription_id, stripe_customer_id, stripe_price_id, plan_name, status, current_period_end) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [userId, session.subscription, session.customer, plan.priceId, plan.name, "active",
           new Date(subscription.current_period_end * 1000).toISOString()]
        );
      }
    }
  }

  if (event.type === "customer.subscription.updated") {
    const sub = event.data.object;
    const priceId = sub.items.data[0]?.price?.id;
    const plan = getPlanByPriceId(priceId);
    db.run(
      "UPDATE subscriptions SET status = ?, stripe_price_id = ?, plan_name = ?, current_period_end = ? WHERE stripe_subscription_id = ?",
      [sub.status, priceId, plan?.name || "Unknown",
       new Date(sub.current_period_end * 1000).toISOString(), sub.id]
    );
  }

  if (event.type === "customer.subscription.deleted") {
    const sub = event.data.object;
    db.run("UPDATE subscriptions SET status = 'canceled' WHERE stripe_subscription_id = ?", [sub.id]);
  }

  return c.json({ received: true });
});

// Get current subscription (protected)
app.get("/api/stripe/subscription", authMiddleware, (c) => {
  const userId = c.get("userId");
  const db = getDb();
  const sub = db.query(
    "SELECT id, stripe_subscription_id, stripe_customer_id, stripe_price_id, plan_name, status, current_period_end, created_at FROM subscriptions WHERE user_id = ?"
  ).get(userId) as any;
  if (!sub) return c.json({ subscription: null });
  return c.json({ subscription: sub });
});

if (isProd) {
  // Production: serve built static files
  app.use("/*", serveStatic({ root: "./dist" }));
  app.get("/*", serveStatic({ path: "./dist/index.html" }));
} else {
  // Development: proxy non-API requests to Vite dev server
  app.all("*", async (c) => {
    const url = new URL(c.req.url);
    if (url.pathname.startsWith("/api/")) {
      return c.notFound();
    }
    const viteUrl = `http://localhost:5173${url.pathname}${url.search}`;
    const response = await fetch(viteUrl, {
      method: c.req.method,
      headers: c.req.raw.headers,
      body: c.req.method !== "GET" && c.req.method !== "HEAD" ? await c.req.raw.text() : undefined,
    });
    return new Response(response.body, response);
  });
}

export default {
  port: 3000,
  fetch: app.fetch,
  hostname: "0.0.0.0",
};
