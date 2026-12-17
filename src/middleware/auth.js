import { timingSafeEqual } from "node:crypto";
import { verifyAuthToken } from "../auth.js";
import { HttpError } from "../errors.js";

function matchesAdminKey(providedKey, adminApiKey) {
  if (!providedKey || !adminApiKey) return false;
  const provided = Buffer.from(providedKey);
  const expected = Buffer.from(adminApiKey);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export function resolveAuthContext(db, authSecret, adminApiKey) {
  return (req, res, next) => {
    const authHeader = req.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      try {
        const payload = verifyAuthToken(token, authSecret);
        const user = db.prepare(
          "SELECT id, name, email, role, avatar_url AS avatarUrl FROM users WHERE id = ?",
        ).get(payload.sub);
        if (!user) {
          return next(new HttpError(401, "Usuário não encontrado."));
        }
        req.user = user;
        return next();
      } catch (err) {
        return next(err);
      }
    }

    const adminKey = req.get("x-admin-api-key");
    if (adminKey && matchesAdminKey(adminKey, adminApiKey)) {
      req.user = { id: null, name: "Administradora", email: null, role: "seller", isApiKey: true };
      return next();
    }

    req.user = null;
    return next();
  };
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return next(new HttpError(401, "Faça login para continuar."));
  }
  return next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new HttpError(401, "Autenticação necessária."));
    }
    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, "Você não tem permissão para realizar esta operação."));
    }
    return next();
  };
}
