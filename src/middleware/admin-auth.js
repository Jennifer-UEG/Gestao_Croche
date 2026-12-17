import { timingSafeEqual } from "node:crypto";
import { HttpError } from "../errors.js";

export function requireAdmin(adminApiKey) {
  return (req, res, next) => {
    if (req.user?.role === "seller") {
      return next();
    }
    if (req.user && req.user.role !== "seller") {
      return next(new HttpError(403, "Acesso restrito à pessoa vendedora."));
    }

    const providedKey = req.get("x-admin-api-key");
    if (!providedKey || !adminApiKey) {
      return next(new HttpError(401, "Autorização de administradora necessária."));
    }

    const provided = Buffer.from(providedKey);
    const expected = Buffer.from(adminApiKey);
    if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      return next(new HttpError(401, "Autorização de administradora necessária."));
    }
    return next();
  };
}
