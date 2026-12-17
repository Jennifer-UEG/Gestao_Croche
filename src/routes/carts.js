import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireObjectBody } from "../middleware/require-object-body.js";
import { createCartService } from "../services/cart-service.js";
import { createOrderService } from "../services/order-service.js";

export function createCartRouter(db) {
  const router = Router();
  const carts = createCartService(db);
  const orders = createOrderService(db);

  router.get("/me", requireAuth, (req, res) => {
    res.json(carts.getOrCreateForUser(req.user.id));
  });

  router.post("/", (req, res) => {
    res.status(201).json(carts.create(req.user?.id ?? null));
  });

  router.get("/:cartId", (req, res) => {
    res.json(carts.get(req.params.cartId));
  });

  router.post("/:cartId/select-all", (req, res) => {
    res.json(carts.selectAll(req.params.cartId));
  });

  router.post("/:cartId/items", requireObjectBody, (req, res) => {
    const { productId, quantity } = req.body;
    res.status(200).json(carts.addItem(req.params.cartId, productId, quantity));
  });

  router.patch("/:cartId/items/:productId", requireObjectBody, (req, res) => {
    res.json(
      carts.updateItem(req.params.cartId, req.params.productId, {
        quantity: req.body.quantity,
        selected: req.body.selected,
      }),
    );
  });

  router.delete("/:cartId/items/:productId", (req, res) => {
    res.json(carts.removeItem(req.params.cartId, req.params.productId));
  });

  router.post("/:cartId/checkout", requireObjectBody, (req, res) => {
    res.status(201).json(orders.checkout(req.params.cartId, req.body, req.user));
  });

  return router;
}
