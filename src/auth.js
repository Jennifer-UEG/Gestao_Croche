import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { HttpError } from "./errors.js";

const SCRYPT_KEYLEN = 64;

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (typeof stored !== "string" || !stored.includes(":")) return false;
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN);
  const expected = Buffer.from(expectedHex, "hex");
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

function toBase64Url(value) {
  return Buffer.from(value).toString("base64url");
}

function fromBase64Url(value) {
  return Buffer.from(value, "base64url").toString("utf8");
}

export function signAuthToken(payload, secret, ttlSeconds = 60 * 60 * 24 * 7) {
  const header = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const body = toBase64Url(JSON.stringify({ ...payload, iat: now, exp: now + ttlSeconds }));
  const signature = createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${signature}`;
}

export function verifyAuthToken(token, secret) {
  if (typeof token !== "string") {
    throw new HttpError(401, "Token de autenticação inválido.");
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new HttpError(401, "Token de autenticação inválido.");
  }
  const [header, body, signature] = parts;
  const expectedSig = createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  const actualBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    throw new HttpError(401, "Sessão inválida ou expirada.");
  }

  let payload;
  try {
    payload = JSON.parse(fromBase64Url(body));
  } catch {
    throw new HttpError(401, "Token de autenticação inválido.");
  }

  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
    throw new HttpError(401, "Sua sessão expirou. Faça login novamente.");
  }
  return payload;
}
