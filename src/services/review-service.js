import { randomUUID } from "node:crypto";
import { HttpError } from "../errors.js";

function parseJsonArray(raw) {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function createReviewService(db) {
  return {
    listByProduct(productId) {
      const rows = db.prepare(`
        SELECT r.id, r.product_id AS productId, r.order_id AS orderId, r.user_id AS userId,
               u.name AS customerName, u.avatar_url AS customerAvatarUrl,
               r.rating, r.comment, r.attachments_json AS attachmentsJson, r.created_at AS createdAt
        FROM reviews r
        JOIN users u ON u.id = r.user_id
        WHERE r.product_id = ?
        ORDER BY r.created_at DESC
      `).all(productId);

      const reviews = rows.map((row) => ({
        id: row.id,
        productId: row.productId,
        orderId: row.orderId,
        userId: row.userId,
        customerName: row.customerName,
        customerAvatarUrl: row.customerAvatarUrl ?? null,
        rating: row.rating,
        comment: row.comment,
        attachments: parseJsonArray(row.attachmentsJson),
        createdAt: row.createdAt,
      }));

      const totalCount = reviews.length;
      const averageRating = totalCount
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / totalCount).toFixed(1))
        : 0;

      return { reviews, totalCount, averageRating };
    },

    create(userId, input) {
      const { orderId, productId, rating, comment = "", attachments = [] } = input;
      if (typeof orderId !== "string" || typeof productId !== "string") {
        throw new HttpError(400, "Informe o pedido e o produto a avaliar.");
      }
      if (!Number.isSafeInteger(rating) || rating < 0 || rating > 5) {
        throw new HttpError(400, "A nota da avaliação deve ser um número inteiro de 0 a 5 estrelas.");
      }
      if (comment !== undefined && typeof comment !== "string") {
        throw new HttpError(400, "A descrição da avaliação deve ser um texto.");
      }
      if (!Array.isArray(attachments) || attachments.length > 3 || attachments.some((a) => typeof a !== "string" || !a.trim())) {
        throw new HttpError(400, "Anexe no máximo 3 URLs válidas de imagem.");
      }

      const order = db.prepare("SELECT id, user_id, status FROM orders WHERE id = ?").get(orderId);
      if (!order || order.user_id !== userId) {
        throw new HttpError(404, "Pedido não encontrado.");
      }
      if (order.status !== "delivered") {
        throw new HttpError(409, "Você só pode avaliar produtos após a entrega do pedido.");
      }

      const item = db.prepare(
        "SELECT id FROM order_items WHERE order_id = ? AND product_id = ?",
      ).get(orderId, productId);
      if (!item) {
        throw new HttpError(404, "Este produto não faz parte do pedido informado.");
      }

      const existing = db.prepare(
        "SELECT id FROM reviews WHERE order_id = ? AND product_id = ? AND user_id = ?",
      ).get(orderId, productId, userId);
      if (existing) {
        throw new HttpError(409, "Você já avaliou este produto neste pedido.");
      }

      const id = randomUUID();
      db.prepare(`
        INSERT INTO reviews (id, product_id, order_id, user_id, rating, comment, attachments_json)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(id, productId, orderId, userId, rating, comment.trim(), JSON.stringify(attachments.map((a) => a.trim())));

      return this.listByProduct(productId);
    },
  };
}
