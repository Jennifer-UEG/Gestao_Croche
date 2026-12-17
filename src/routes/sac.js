import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/admin-auth.js";
import { requireObjectBody } from "../middleware/require-object-body.js";
import { createSacService } from "../services/sac-service.js";

export function createSacRouter(db, adminApiKey) {
  const router = Router();
  const sac = createSacService(db);
  const sellerOnly = requireAdmin(adminApiKey);

  router.post("/", requireObjectBody, (req, res) => {
    res.status(201).json(sac.create(req.user, req.body));
  });

  router.get("/mine", requireAuth, (req, res) => {
    res.json(sac.listForCustomer(req.user.id));
  });

  router.get("/", sellerOnly, (req, res) => {
    res.json(sac.listAll());
  });

  router.patch("/:id/reply", sellerOnly, requireObjectBody, (req, res) => {
    res.json(sac.reply(req.params.id, req.body.reply));
  });

  return router;
}
