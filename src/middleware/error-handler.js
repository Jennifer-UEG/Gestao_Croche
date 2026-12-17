import { HttpError } from "../errors.js";

export function notFound(req, res, next) {
  next(new HttpError(404, "Rota não encontrada."));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const isBadJson = error instanceof SyntaxError && error.status === 400 && "body" in error;
  const status = error instanceof HttpError ? error.status : isBadJson ? 400 : 500;
  if (status === 500) console.error(error);
  return res.status(status).json({
    error: status === 500 ? "Erro interno do servidor." : isBadJson ? "JSON inválido." : error.message,
  });
}
