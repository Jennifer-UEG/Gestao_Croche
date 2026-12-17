import express, { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireObjectBody } from "../middleware/require-object-body.js";
import { createUploadService } from "../services/upload-service.js";

export function createUploadRouter(uploadsDir) {
  const router = Router();
  const uploads = createUploadService(uploadsDir);

  router.post(
    "/",
    express.json({ limit: "8mb" }),
    requireAuth,
    requireObjectBody,
    (req, res) => {
      const result = uploads.saveBase64(req.body);
      res.status(201).json(result);
    },
  );

  return router;
}
