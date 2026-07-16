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
  const userId = c.get("userId");
  const totalQuotes = db.query("SELECT COUNT(*) as count FROM quotes").get() as { count: number };
  const sentQuotes = db.query("SELECT COUNT(*) as count FROM quotes WHERE status = 'sent'").get() as { count: number };
  const acceptedQuotes = db.query("SELECT COUNT(*) as count FROM quotes WHERE status = 'accepted'").get() as { count: number };
  const totalCustomers = db.query("SELECT COUNT(*) as count FROM customers").get() as { count: number };

  return c.json({
    totalQuotes: totalQuotes.count,
    sentQuotes: sentQuotes.count,
    acceptedQuotes: acceptedQuotes.count,
    responseRate: sentQuotes.count > 0 ? Math.round((acceptedQuotes.count / sentQuotes.count) * 100) : 0,
    totalCustomers: totalCustomers.count,
  });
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
