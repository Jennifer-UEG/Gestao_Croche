import { randomUUID } from "node:crypto";
import { PRODUCT_CATEGORIES } from "../constants.js";
import { HttpError } from "../errors.js";

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function fuzzyMatchScore(name, description, rawQuery) {
  const query = normalizeText(rawQuery);
  if (!query) return 1;

  const normName = normalizeText(name);
  const normDesc = normalizeText(description);
  if (normName.includes(query)) return 100;

  const tokens = query.split(/\s+/).filter(Boolean);
  if (tokens.length > 0 && tokens.every((token) => normName.includes(token))) {
    return 80;
  }

  // Subsequence / approximate character match on product name for typos or partial fragments
  let qIdx = 0;
  for (let i = 0; i < normName.length && qIdx < query.length; i++) {
    if (normName[i] === query[qIdx]) qIdx++;
  }
  if (qIdx === query.length && query.length >= 2) {
    return 50;
  }

  // Light Levenshtein check against words in product name
  const words = normName.split(/\s+/);
  for (const word of words) {
    if (word.length >= 3 && query.length >= 3 && Math.abs(word.length - query.length) <= 2) {
      let mismatches = 0;
      const minLen = Math.min(word.length, query.length);
      for (let i = 0; i < minLen; i++) {
        if (word[i] !== query[i]) mismatches++;
      }
      mismatches += Math.abs(word.length - query.length);
      if (mismatches <= 2) return 40;
    }
  }

  if (normDesc.includes(query)) return 20;
  return 0;
}

function validateImages(images) {
  if (!Array.isArray(images)) {
    throw new HttpError(400, "As fotos do produto devem ser informadas em uma lista.");
  }
  if (images.length > 3) {
    throw new HttpError(400, "Cada produto pode ter no máximo 3 fotos.");
  }
  const cleaned = [];
  for (const item of images) {
    if (typeof item !== "string" || !item.trim()) {
      throw new HttpError(400, "Cada foto do produto deve ser uma URL válida.");
    }
    cleaned.push(item.trim());
  }
  return cleaned;
}

function validateProductFields(input, partial = false) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpError(400, "Os dados do produto devem ser um objeto.");
  }

  const fields = {};
  const allowed = partial
    ? ["name", "description", "priceCents", "stock", "active", "category", "images"]
    : ["name", "description", "priceCents", "stock", "category", "images"];

  for (const key of Object.keys(input)) {
    if (!allowed.includes(key)) {
      throw new HttpError(400, `Campo não permitido: ${key}`);
    }
  }

  if (!partial || "name" in input) {
    if (typeof input.name !== "string" || !input.name.trim()) {
      throw new HttpError(400, "O nome do produto é obrigatório.");
    }
    fields.name = input.name.trim();
  }

  if (!partial || "description" in input) {
    if (input.description !== undefined && typeof input.description !== "string") {
      throw new HttpError(400, "A descrição deve ser um texto.");
    }
    fields.description = input.description?.trim() ?? "";
  }

  if (!partial || "priceCents" in input) {
    if (!Number.isSafeInteger(input.priceCents) || input.priceCents <= 0) {
      throw new HttpError(400, "O preço deve ser informado em centavos e maior que zero.");
    }
    fields.priceCents = input.priceCents;
  }

  if (!partial || "stock" in input) {
    if (!Number.isSafeInteger(input.stock) || input.stock < 0) {
      throw new HttpError(400, "O estoque deve ser um número inteiro igual ou maior que zero.");
    }
    fields.stock = input.stock;
  }

  if ("category" in input || !partial) {
    const category = input.category ?? "Outros";
    if (typeof category !== "string" || !PRODUCT_CATEGORIES.includes(category)) {
      throw new HttpError(400, `Categoria inválida. Categorias válidas: ${PRODUCT_CATEGORIES.join(", ")}.`);
    }
    fields.category = category;
  }

  if ("images" in input || !partial) {
    fields.imagesJson = JSON.stringify(validateImages(input.images ?? []));
  }

  if ("active" in input) {
    if (typeof input.active !== "boolean") {
      throw new HttpError(400, "O campo active deve ser booleano.");
    }
    fields.active = Number(input.active);
  }

  if (partial && Object.keys(fields).length === 0) {
    throw new HttpError(400, "Informe ao menos um campo válido para atualizar.");
  }

  return fields;
}

function parseImages(raw) {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toProduct(row) {
  if (!row) return null;
  const images = parseImages(row.images_json);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category || "Outros",
    images,
    price_cents: row.price_cents,
    priceCents: row.price_cents,
    stock: row.stock,
    active: Boolean(row.active),
    soldCount: Number(row.sold_count ?? 0),
    averageRating: row.average_rating ? Number(Number(row.average_rating).toFixed(1)) : 0,
    reviewCount: Number(row.review_count ?? 0),
    created_at: row.created_at,
    createdAt: row.created_at,
    updated_at: row.updated_at,
    updatedAt: row.updated_at,
  };
}

const PRODUCT_SELECT = `
  SELECT p.*,
    COALESCE((
      SELECT SUM(oi.quantity)
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE oi.product_id = p.id AND o.status NOT IN ('rejected', 'cancelled')
    ), 0) AS sold_count,
    COALESCE((
      SELECT AVG(r.rating) FROM reviews r WHERE r.product_id = p.id
    ), 0) AS average_rating,
    COALESCE((
      SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id
    ), 0) AS review_count
  FROM products p
`;

export function createProductService(db) {
  return {
    list({
      includeInactive = false,
      search = "",
      categories = [],
      sort = "newest",
      page = null,
      pageSize = 12,
      paginated = false,
    } = {}) {
      const rows = includeInactive
        ? db.prepare(`${PRODUCT_SELECT} ORDER BY p.created_at DESC`).all()
        : db.prepare(`${PRODUCT_SELECT} WHERE p.active = 1 ORDER BY p.created_at DESC`).all();

      let items = rows.map(toProduct);

      if (Array.isArray(categories) && categories.length > 0) {
        const categorySet = new Set(categories);
        items = items.filter((item) => categorySet.has(item.category));
      }

      if (typeof search === "string" && search.trim()) {
        items = items
          .map((item) => ({ item, score: fuzzyMatchScore(item.name, item.description, search) }))
          .filter((entry) => entry.score > 0)
          .sort((a, b) => b.score - a.score)
          .map((entry) => entry.item);
      }

      if (sort === "price_asc") {
        items.sort((a, b) => a.priceCents - b.priceCents);
      } else if (sort === "price_desc") {
        items.sort((a, b) => b.priceCents - a.priceCents);
      } else if (sort === "best_selling") {
        items.sort((a, b) => b.soldCount - a.soldCount || b.createdAt.localeCompare(a.createdAt));
      } else if (sort === "newest" && !(typeof search === "string" && search.trim())) {
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }

      if (paginated || page !== null) {
        const safePageSize = Math.min(Math.max(Number(pageSize) || 12, 1), 48);
        const total = items.length;
        const totalPages = Math.max(1, Math.ceil(total / safePageSize));
        const safePage = Math.min(Math.max(Number(page) || 1, 1), totalPages);
        const start = (safePage - 1) * safePageSize;
        return {
          items: items.slice(start, start + safePageSize),
          total,
          page: safePage,
          pageSize: safePageSize,
          totalPages,
        };
      }

      return items;
    },

    get(id, { includeInactive = false } = {}) {
      const row = db.prepare(
        `${PRODUCT_SELECT} WHERE p.id = ? ${includeInactive ? "" : "AND p.active = 1"}`,
      ).get(id);
      if (!row) throw new HttpError(404, "Produto não encontrado.");
      return toProduct(row);
    },

    create(input) {
      const fields = validateProductFields(input);
      const id = randomUUID();
      db.prepare(`
        INSERT INTO products (id, name, description, category, images_json, price_cents, stock)
        VALUES (@id, @name, @description, @category, @imagesJson, @priceCents, @stock)
      `).run({ id, ...fields });
      return this.get(id, { includeInactive: true });
    },

    update(id, input) {
      this.get(id, { includeInactive: true });
      const fields = validateProductFields(input, true);
      const columns = {
        name: "name",
        description: "description",
        category: "category",
        imagesJson: "images_json",
        priceCents: "price_cents",
        stock: "stock",
        active: "active",
      };
      const assignments = Object.keys(fields)
        .map((key) => `${columns[key]} = @${key}`)
        .join(", ");
      db.prepare(`UPDATE products SET ${assignments}, updated_at = CURRENT_TIMESTAMP WHERE id = @id`)
        .run({ id, ...fields });
      return this.get(id, { includeInactive: true });
    },

    deactivate(id) {
      this.get(id, { includeInactive: true });
      db.prepare("UPDATE products SET active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);
    },
  };
}
