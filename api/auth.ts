import { getDb } from "./db";
import { createMiddleware } from "hono/factory";

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function hashPassword(password: string): string {
  return Bun.password.hashSync(password, { algorithm: "bcrypt", cost: 10 });
}

export function verifyPassword(password: string, hash: string): boolean {
  return Bun.password.verifySync(password, hash);
}

export function createSession(userId: number): string {
  const db = getDb();
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();

  db.run("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)", [
    sessionId,
    userId,
    expiresAt,
  ]);

  return sessionId;
}

export function getSession(sessionId: string) {
  const db = getDb();
  return db
    .query(
      `SELECT s.id, s.user_id, s.expires_at, u.email, u.business_name, u.phone, u.logo, u.onboarding_complete, u.email_followups, u.sms_followups, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > datetime('now')`
    )
    .get(sessionId) as {
    id: string;
    user_id: number;
    expires_at: string;
    email: string;
    business_name: string;
    phone: string;
    logo: string | null;
    onboarding_complete: number;
    email_followups: number;
    sms_followups: number;
    created_at: string;
  } | null;
}

export function deleteSession(sessionId: string): void {
  const db = getDb();
  db.run("DELETE FROM sessions WHERE id = ?", [sessionId]);
}

export function getUserById(userId: number) {
  const db = getDb();
  return db
    .query("SELECT id, email, business_name, phone, logo, onboarding_complete, email_followups, sms_followups, created_at FROM users WHERE id = ?")
    .get(userId) as {
    id: number;
    email: string;
    business_name: string;
    phone: string;
    logo: string | null;
    onboarding_complete: number;
    email_followups: number;
    sms_followups: number;
    created_at: string;
  } | null;
}

export function updateUser(userId: number, data: {
  businessName?: string;
  logo?: string;
  emailFollowups?: boolean;
  smsFollowups?: boolean;
  onboardingComplete?: boolean;
}) {
  const db = getDb();
  const fields: string[] = [];
  const values: (string | number)[] = [];

  if (data.businessName !== undefined) {
    fields.push("business_name = ?");
    values.push(data.businessName);
  }
  if (data.logo !== undefined) {
    fields.push("logo = ?");
    values.push(data.logo);
  }
  if (data.emailFollowups !== undefined) {
    fields.push("email_followups = ?");
    values.push(data.emailFollowups ? 1 : 0);
  }
  if (data.smsFollowups !== undefined) {
    fields.push("sms_followups = ?");
    values.push(data.smsFollowups ? 1 : 0);
  }
  if (data.onboardingComplete !== undefined) {
    fields.push("onboarding_complete = ?");
    values.push(data.onboardingComplete ? 1 : 0);
  }

  if (fields.length > 0) {
    values.push(userId);
    db.run(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`, values);
  }

  return getUserById(userId);
}

// Auth middleware — extracts session from Authorization header
export const authMiddleware = createMiddleware(async (c, next) => {
  const authHeader = c.req.header("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const sessionId = authHeader.slice(7);
  const session = getSession(sessionId);

  if (!session) {
    return c.json({ error: "Invalid or expired session" }, 401);
  }

  c.set("session", session);
  c.set("userId", session.user_id);

  await next();
});
