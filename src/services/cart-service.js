import { randomUUID } from "node:crypto";
import { HttpError } from "../errors.js";

function validateQuantity(quantity) {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new HttpError(400, "A quantidade deve ser um número inteiro maior que zero.");
  }
}

function parseImages(raw) {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function createCartService(db) {
  function getCart(id) {
    const cart = db.prepare(
      "SELECT id, user_id AS userId, status, created_at AS createdAt FROM carts WHERE id = ?",
    ).get(id);
    if (!cart) throw new HttpError(404, "Carrinho não encontrado.");

    const rows = db.prepare(`
      SELECT ci.product_id AS productId, p.name, p.category, p.images_json AS imagesJson,
        p.price_cents AS priceCents, p.stock, p.active, ci.quantity, ci.selected,
        (p.price_cents * ci.quantity) AS subtotalCents
      FROM cart_items ci
      JOIN products p ON p.id = ci.product_id
      WHERE ci.cart_id = ?
      ORDER BY p.name
    `).all(id);

    const items = rows.map((row) => ({
      productId: row.productId,
      name: row.name,
      category: row.category || "Outros",
      images: parseImages(row.imagesJson),
      priceCents: row.priceCents,
      stock: row.stock,
      active: Boolean(row.active),
      quantity: row.quantity,
      selected: Boolean(row.selected),
      subtotalCents: row.subtotalCents,
    }));

    const selectedItems = items.filter((item) => item.selected);
    const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
    const selectedTotalCents = selectedItems.reduce((sum, item) => sum + item.subtotalCents, 0);

    return {
      ...cart,
      items,
      totalUnits,
      selectedTotalCents,
      totalCents: selectedTotalCents,
    };
  }

  function assertActive(id) {
    const cart = db.prepare("SELECT status FROM carts WHERE id = ?").get(id);
    if (!cart) throw new HttpError(404, "Carrinho não encontrado.");
    if (cart.status !== "active") throw new HttpError(409, "Este carrinho já foi finalizado.");
  }

  return {
    create(userId = null) {
      const id = randomUUID();
      db.prepare("INSERT INTO carts (id, user_id) VALUES (?, ?)").run(id, userId);
      return getCart(id);
    },

    getOrCreateForUser(userId) {
      const existing = db.prepare(
        "SELECT id FROM carts WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1",
      ).get(userId);
      if (existing) return getCart(existing.id);
      return this.create(userId);
    },

    get: getCart,

    addItem(cartId, productId, quantity) {
      validateQuantity(quantity);
      assertActive(cartId);
      const product = db.prepare("SELECT id FROM products WHERE id = ? AND active = 1").get(productId);
      if (!product) throw new HttpError(404, "Produto não encontrado ou indisponível.");

      const currentItem = db.prepare(
        "SELECT quantity FROM cart_items WHERE cart_id = ? AND product_id = ?",
      ).get(cartId, productId);
      if (!Number.isSafeInteger((currentItem?.quantity ?? 0) + quantity)) {
        throw new HttpError(400, "A quantidade total do item excede o limite suportado.");
      }

      db.prepare(`
        INSERT INTO cart_items (cart_id, product_id, quantity, selected) VALUES (?, ?, ?, 1)
        ON CONFLICT(cart_id, product_id) DO UPDATE SET quantity = quantity + excluded.quantity, selected = 1
      `).run(cartId, productId, quantity);
      return getCart(cartId);
    },

    updateItem(cartId, productId, { quantity, selected } = {}) {
      assertActive(cartId);
      const existing = db.prepare(
        "SELECT quantity, selected FROM cart_items WHERE cart_id = ? AND product_id = ?",
      ).get(cartId, productId);
      if (!existing) throw new HttpError(404, "Item não encontrado no carrinho.");

      const nextQty = quantity !== undefined ? quantity : existing.quantity;
      if (quantity !== undefined) validateQuantity(nextQty);

      const nextSelected = selected !== undefined ? (selected ? 1 : 0) : existing.selected;

      db.prepare(
        "UPDATE cart_items SET quantity = ?, selected = ? WHERE cart_id = ? AND product_id = ?",
      ).run(nextQty, nextSelected, cartId, productId);
      return getCart(cartId);
    },

    selectAll(cartId) {
      assertActive(cartId);
      db.prepare("UPDATE cart_items SET selected = 1 WHERE cart_id = ?").run(cartId);
      return getCart(cartId);
    },

    removeItem(cartId, productId) {
      assertActive(cartId);
      const result = db.prepare("DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?")
        .run(cartId, productId);
      if (result.changes === 0) throw new HttpError(404, "Item não encontrado no carrinho.");
      return getCart(cartId);
    },
  };
}
