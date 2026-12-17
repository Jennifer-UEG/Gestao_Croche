import { Router } from "express";
import { requireAdmin } from "../middleware/admin-auth.js";
import { requireRole } from "../middleware/auth.js";
import { requireObjectBody } from "../middleware/require-object-body.js";
import { createOrderService } from "../services/order-service.js";

export function createOrderRouter(db, adminApiKey) {
  const router = Router();
  const orders = createOrderService(db);
  const sellerOnly = requireAdmin(adminApiKey);

  router.get("/mine", requireRole("customer"), (req, res) => {
    res.json(orders.listForUser(req.user.id));
  });

  router.get("/tracking/:id", (req, res) => {
    res.json(orders.track(req.params.id, req.get("x-tracking-token")));
  });

  router.get("/", sellerOnly, (req, res) => {
    res.json(
      orders.list({
        status: typeof req.query.status === "string" ? req.query.status : null,
        paymentMethod: typeof req.query.paymentMethod === "string" ? req.query.paymentMethod : null,
      }),
    );
  });

  router.patch("/:id/status", sellerOnly, requireObjectBody, (req, res) => {
    res.json(
      orders.updateStatus(req.params.id, req.body.status, {
        retryInDays: req.body.retryInDays,
        note: req.body.note,
      }),
    );
  });

  router.post("/:id/payment-review", sellerOnly, requireObjectBody, (req, res) => {
    res.json(orders.reviewPayment(req.params.id, req.body));
  });

  return router;
}
