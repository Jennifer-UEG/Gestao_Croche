import fs from "node:fs";
import path from "node:path";
import express from "express";
import { ORDER_STATUS_LABELS, PRODUCT_CATEGORIES, STORE_INFO } from "./constants.js";
import { createDemoArtRouter } from "./demo-art.js";
import { resolveAuthContext } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/error-handler.js";
import { createAddressRouter } from "./routes/addresses.js";
import { createAuthRouter } from "./routes/auth.js";
import { createCartRouter } from "./routes/carts.js";
import { createOrderRouter } from "./routes/orders.js";
import { createProductRouter } from "./routes/products.js";
import { createReviewRouter } from "./routes/reviews.js";
import { createSacRouter } from "./routes/sac.js";
import { createUploadRouter } from "./routes/uploads.js";
import { ensureDefaultUsers } from "./seed.js";

export function createApp({
  db,
  adminApiKey,
  authSecret = adminApiKey || "dev-auth-secret-key-at-least-32-chars",
  uploadsDir = "./data/uploads",
  frontendDistDir = null,
}) {
  if (!db) throw new Error("A conexão com o banco de dados é obrigatória.");

  ensureDefaultUsers(db);
  fs.mkdirSync(uploadsDir, { recursive: true });

  const app = express();
  app.disable("x-powered-by");

  // Basic CORS for Vite dev server
  app.use((req, res, next) => {
    const origin = req.get("origin");
    if (origin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization,x-admin-api-key,x-tracking-token");
    }
    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }
    return next();
  });

  const attachUser = resolveAuthContext(db, authSecret, adminApiKey);

  app.use("/uploads", express.static(path.resolve(uploadsDir)));
  app.use("/api/demo-art", createDemoArtRouter());

  // Mount uploads before global 100kb JSON limit
  app.use("/api/uploads", attachUser, createUploadRouter(uploadsDir));

  app.use(express.json({ limit: "100kb" }));
  app.use(attachUser);

  app.get("/health", (req, res) => res.json({ status: "ok" }));
  app.get("/api/store-info", (req, res) => {
    res.json({
      store: STORE_INFO,
      categories: PRODUCT_CATEGORIES,
      statusLabels: ORDER_STATUS_LABELS,
    });
  });

  app.use("/api/auth", createAuthRouter(db, authSecret));
  app.use("/api/addresses", createAddressRouter(db));
  app.use("/api/products", createProductRouter(db, adminApiKey));
  app.use("/api/carts", createCartRouter(db));
  app.use("/api/orders", createOrderRouter(db, adminApiKey));
  app.use("/api/reviews", createReviewRouter(db));
  app.use("/api/sac", createSacRouter(db, adminApiKey));

  if (frontendDistDir && fs.existsSync(frontendDistDir)) {
    app.use(express.static(frontendDistDir));
    app.get(/^(?!\/api|\/uploads|\/health).*/, (req, res) => {
      res.sendFile(path.join(frontendDistDir, "index.html"));
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
