import { Hono } from "hono";
import { serveStatic } from "hono/bun";
import { getDb } from "./db";

const app = new Hono();
const isProd = process.env.NODE_ENV === "production";

// Initialize database on start
getDb();

// API routes
app.get("/api/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/api/stats", (c) => {
  const db = getDb();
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
