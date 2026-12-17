import { HttpError } from "../errors.js";

export function requireObjectBody(req, res, next) {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return next(new HttpError(400, "O corpo da requisição deve ser um objeto JSON."));
  }
  return next();
}
