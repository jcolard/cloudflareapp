import type { AstroCookies } from "astro";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

const SESSION_COOKIE = "session_token";

// ─── Types ─────────────────────────────────────────────────────────────────────
export type SessionUser = {
  id: number;
  email: string;
};

/**
 * Vérifie la session à partir du cookie.
 * Implémentation simplifiée : le cookie contient l'userId en clair.
 *
 * ⚠️  En production, utiliser un vrai token signé (JWT ou crypto.subtle HMAC)
 *     stocké dans un KV ou D1, avec expiration.
 */
export async function getSession(
  cookies: AstroCookies,
  db: D1Database
): Promise<SessionUser | null> {
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    // Token format simple : "userId:email" (en prod → JWT signé)
    const [rawId] = token.split(":");
    const userId = parseInt(rawId, 10);
    if (isNaN(userId)) return null;

    const drizzle = getDb(db);
    const [user] = await drizzle
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    return user ?? null;
  } catch {
    return null;
  }
}

/**
 * Crée la session en posant un cookie sécurisé.
 */
export function createSession(cookies: AstroCookies, user: SessionUser): void {
  const token = `${user.id}:${user.email}`;
  cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,  // Inaccessible au JS côté client
    secure: true,    // HTTPS uniquement (Cloudflare gère le TLS)
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 jours
  });
}

/**
 * Détruit la session.
 */
export function destroySession(cookies: AstroCookies): void {
  cookies.delete(SESSION_COOKIE, { path: "/" });
}

/**
 * Hash du mot de passe avec l'API Web Crypto (disponible sur Cloudflare Workers).
 * Utilise PBKDF2 — bien plus sûr que bcrypt en edge runtime.
 */
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const derivedBits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 100_000 },
    keyMaterial,
    256
  );

  const hashArray = Array.from(new Uint8Array(derivedBits));
  const saltArray = Array.from(salt);

  // Format stocké : "salt_hex:hash_hex"
  return [
    saltArray.map((b) => b.toString(16).padStart(2, "0")).join(""),
    hashArray.map((b) => b.toString(16).padStart(2, "0")).join(""),
  ].join(":");
}

/**
 * Vérifie un mot de passe contre un hash stocké.
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const [saltHex, hashHex] = storedHash.split(":");
  if (!saltHex || !hashHex) return false;

  const encoder = new TextEncoder();
  const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map((b) => parseInt(b, 16)));

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const derivedBits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 100_000 },
    keyMaterial,
    256
  );

  const candidateHex = Array.from(new Uint8Array(derivedBits))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return candidateHex === hashHex;
}
