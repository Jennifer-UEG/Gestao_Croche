import "dotenv/config";
import path from "node:path";
import { createApp } from "./app.js";
import { createDatabase } from "./database.js";
import { seedDemoCatalog } from "./seed.js";

const adminApiKey = process.env.ADMIN_API_KEY;
if (!adminApiKey || adminApiKey.length < 32) {
  throw new Error("Configure ADMIN_API_KEY com pelo menos 32 caracteres antes de iniciar.");
}

const port = Number(process.env.PORT ?? 3000);
const db = createDatabase(process.env.DATABASE_PATH ?? "./data/croche.sqlite");
seedDemoCatalog(db);

const app = createApp({
  db,
  adminApiKey,
  authSecret: process.env.AUTH_SECRET ?? adminApiKey,
  uploadsDir: process.env.UPLOADS_DIR ?? "./data/uploads",
  frontendDistDir: path.resolve("frontend/dist"),
});

const server = app.listen(port, () => {
  console.log(`API disponível em http://localhost:${port}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
