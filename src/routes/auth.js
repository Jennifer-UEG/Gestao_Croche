import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireObjectBody } from "../middleware/require-object-body.js";
import { createUserService } from "../services/user-service.js";

export function createAuthRouter(db, authSecret) {
  const router = Router();
  const users = createUserService(db, authSecret);

  router.post("/register", requireObjectBody, (req, res) => {
    res.status(201).json(users.register(req.body));
  });

  router.post("/login", requireObjectBody, (req, res) => {
    res.json(users.login(req.body));
  });

  router.get("/me", requireAuth, (req, res) => {
    if (!req.user.id) {
      return res.json(req.user);
    }
    return res.json(users.getProfile(req.user.id));
  });

  router.patch("/me", requireAuth, requireObjectBody, (req, res) => {
    res.json(users.updateProfile(req.user.id, req.body));
  });

  return router;
}
