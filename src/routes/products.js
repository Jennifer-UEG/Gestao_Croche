import { Router } from "express";
import { requireAdmin } from "../middleware/admin-auth.js";
import { requireObjectBody } from "../middleware/require-object-body.js";
import { createProductService } from "../services/product-service.js";
import { createReviewService } from "../services/review-service.js";

export function createProductRouter(db, adminApiKey) {
  const router = Router();
  const products = createProductService(db);
  const reviews = createReviewService(db);
  const adminOnly = requireAdmin(adminApiKey);

  router.get("/", (req, res) => {
    const rawCategories = req.query.categories;
    const categories = typeof rawCategories === "string"
      ? rawCategories.split(",").map((c) => c.trim()).filter(Boolean)
      : Array.isArray(rawCategories)
        ? rawCategories.map((c) => String(c).trim()).filter(Boolean)
        : [];

    const includeInactive = req.user?.role === "seller" && req.query.includeInactive === "true";
    const paginated = req.query.paginated === "true" || req.query.paginated === "1" || req.query.page !== undefined;

    res.json(products.list({
      includeInactive,
      search: typeof req.query.search === "string" ? req.query.search : "",
      categories,
      sort: typeof req.query.sort === "string" ? req.query.sort : "newest",
      page: req.query.page !== undefined ? Number(req.query.page) : null,
      pageSize: req.query.pageSize !== undefined ? Number(req.query.pageSize) : 12,
      paginated,
    }));
  });

  router.get("/:id", (req, res) => {
    const includeInactive = req.user?.role === "seller";
    const product = products.get(req.params.id, { includeInactive });
    const reviewData = reviews.listByProduct(req.params.id);
    res.json({
      ...product,
      reviews: reviewData.reviews,
      averageRating: reviewData.averageRating,
      reviewCount: reviewData.totalCount,
    });
  });

  router.post("/", adminOnly, requireObjectBody, (req, res) => {
    res.status(201).json(products.create(req.body));
  });

  router.patch("/:id", adminOnly, requireObjectBody, (req, res) => {
    res.json(products.update(req.params.id, req.body));
  });

  router.delete("/:id", adminOnly, (req, res) => {
    products.deactivate(req.params.id);
    res.status(204).end();
  });

  return router;
}
