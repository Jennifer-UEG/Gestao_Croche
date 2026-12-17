import { Router } from "express";
import { requireRole } from "../middleware/auth.js";
import { requireObjectBody } from "../middleware/require-object-body.js";
import { createAddressService } from "../services/address-service.js";

export function createAddressRouter(db) {
  const router = Router();
  const addresses = createAddressService(db);

  router.use(requireRole("customer"));

  router.get("/", (req, res) => {
    res.json(addresses.list(req.user.id));
  });

  router.post("/", requireObjectBody, (req, res) => {
    res.status(201).json(addresses.create(req.user.id, req.body));
  });

  router.patch("/:id", requireObjectBody, (req, res) => {
    res.json(addresses.update(req.user.id, req.params.id, req.body));
  });

  router.delete("/:id", (req, res) => {
    addresses.remove(req.user.id, req.params.id);
    res.status(204).end();
  });

  return router;
}
