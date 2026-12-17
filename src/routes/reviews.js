import { Router } from "express";
import { requireRole } from "../middleware/auth.js";
import { requireObjectBody } from "../middleware/require-object-body.js";
import { createReviewService } from "../services/review-service.js";

export function createReviewRouter(db) {
  const router = Router();
  const reviews = createReviewService(db);

  router.get("/product/:productId", (req, res) => {
    res.json(reviews.listByProduct(req.params.productId));
  });

  router.post("/", requireRole("customer"), requireObjectBody, (req, res) => {
    res.status(201).json(reviews.create(req.user.id, req.body));
  });

  return router;
}
