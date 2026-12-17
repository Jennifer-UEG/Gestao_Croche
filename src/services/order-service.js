import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { ORDER_STATUS_LABELS, ORDER_TRANSITIONS } from "../constants.js";
import { inTransaction } from "../database.js";
import { HttpError } from "../errors.js";
import { formatAddressText } from "./address-service.js";

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function parseJson(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function validateCheckout(db, input, user) {
  const customerName = user?.name || (typeof input.customerName === "string" ? input.customerName.trim() : "");
  const customerEmail = user?.email || (typeof input.customerEmail === "string" ? input.customerEmail.trim().toLowerCase() : "");

  if (!customerName) {
    throw new HttpError(400, "Informe o nome do cliente.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    throw new HttpError(400, "Informe um e-mail válido.");
  }

  let shippingAddress = "";
  let addressSnapshot = null;

  if (input.addressId) {
    if (!user?.id) {
      throw new HttpError(401, "Faça login para usar um endereço salvo.");
    }
    const addr = db.prepare("SELECT * FROM addresses WHERE id = ? AND user_id = ?").get(input.addressId, user.id);
    if (!addr) {
      throw new HttpError(404, "Endereço de entrega não encontrado.");
    }
    addressSnapshot = {
      id: addr.id,
      label: addr.label,
      street: addr.street,
      number: addr.number,
      noNumber: Boolean(addr.no_number),
      complement: addr.complement,
      reference: addr.reference,
      zipCode: addr.zip_code,
      state: addr.state,
      city: addr.city,
      neighborhood: addr.neighborhood,
    };
    shippingAddress = formatAddressText(addressSnapshot);
  } else if (typeof input.shippingAddress === "string" && input.shippingAddress.trim()) {
    shippingAddress = input.shippingAddress.trim();
  } else {
    throw new HttpError(400, "Informe ou selecione um endereço de entrega.");
  }

  const isLegacyAnonymous = !user && !input.paymentMethod;
  const paymentMethod = input.paymentMethod ?? "pix";
  if (!["pix", "card"].includes(paymentMethod)) {
    throw new HttpError(400, "Forma de pagamento inválida. Escolha Pix ou cartão de crédito.");
  }

  let installments = 1;
  let cardLast4 = null;
  let pixReceiptUrl = null;
  let initialStatus = "pending";
  let paymentStatus = "pending";
  let initialNote = "Pedido criado.";

  if (!isLegacyAnonymous) {
    if (paymentMethod === "card") {
      const parsedInstallments = input.installments ?? 1;
      if (!Number.isSafeInteger(parsedInstallments) || parsedInstallments < 1 || parsedInstallments > 3) {
        throw new HttpError(400, "O cartão de crédito permite entre 1 e 3 parcelas sem juros.");
      }
      installments = parsedInstallments;
      if (input.cardLast4 !== undefined) {
        if (typeof input.cardLast4 !== "string" || !/^\d{4}$/.test(input.cardLast4)) {
          throw new HttpError(400, "Informe apenas os 4 últimos dígitos do cartão.");
        }
        cardLast4 = input.cardLast4;
      }
      paymentStatus = "approved";
      initialStatus = "approved";
      initialNote = `Pagamento no cartão aprovado (${installments}x sem juros${cardLast4 ? `, final ${cardLast4}` : ""}).`;
    } else {
      if (typeof input.pixReceiptUrl !== "string" || !input.pixReceiptUrl.trim()) {
        throw new HttpError(400, "Anexe o comprovante Pix para enviar o pedido para aprovação.");
      }
      pixReceiptUrl = input.pixReceiptUrl.trim();
      paymentStatus = "pending";
      initialStatus = "awaiting_payment_approval";
      initialNote = "Comprovante Pix enviado. Aguardando análise da vendedora.";
    }
  }

  const selectedProductIds = Array.isArray(input.selectedProductIds)
    ? input.selectedProductIds.filter((id) => typeof id === "string" && id.trim())
    : null;

  return {
    userId: user?.id ?? null,
    customerName,
    customerEmail,
    shippingAddress,
    addressSnapshot,
    paymentMethod,
    paymentStatus,
    installments,
    cardLast4,
    pixReceiptUrl,
    initialStatus,
    initialNote,
    selectedProductIds,
  };
}

function getOrder(db, id, viewerUserId = null) {
  const order = db.prepare(`
    SELECT id, user_id AS userId, customer_name AS customerName, customer_email AS customerEmail,
      shipping_address AS shippingAddress, address_snapshot_json AS addressSnapshotJson,
      payment_method AS paymentMethod, payment_status AS paymentStatus, installments,
      card_last4 AS cardLast4, pix_receipt_url AS pixReceiptUrl,
      rejection_reason AS rejectionReason, rejection_contact_phone AS rejectionContactPhone,
      retry_in_days AS retryInDays, status, total_cents AS totalCents,
      created_at AS createdAt, updated_at AS updatedAt
    FROM orders WHERE id = ?
  `).get(id);
  if (!order) throw new HttpError(404, "Pedido não encontrado.");

  order.addressSnapshot = parseJson(order.addressSnapshotJson);
  delete order.addressSnapshotJson;
  order.statusLabel = ORDER_STATUS_LABELS[order.status] ?? order.status;

  const items = db.prepare(`
    SELECT oi.product_id AS productId, oi.product_name AS name,
      oi.unit_price_cents AS unitPriceCents, oi.quantity,
      p.images_json AS imagesJson
    FROM order_items oi
    LEFT JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = ?
    ORDER BY oi.id
  `).all(id);

  order.items = items.map((item) => {
    const images = parseJson(item.imagesJson) || [];
    let reviewed = false;
    if (viewerUserId) {
      const reviewRow = db.prepare(
        "SELECT id FROM reviews WHERE order_id = ? AND product_id = ? AND user_id = ?",
      ).get(id, item.productId, viewerUserId);
      reviewed = Boolean(reviewRow);
    }
    return {
      productId: item.productId,
      name: item.name,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
      image: images[0] ?? null,
      reviewed,
    };
  });

  order.events = db.prepare(`
    SELECT id, status, note, retry_in_days AS retryInDays, actor_role AS actorRole, created_at AS createdAt
    FROM order_events
    WHERE order_id = ?
    ORDER BY id ASC
  `).all(id).map((ev) => ({
    ...ev,
    statusLabel: ORDER_STATUS_LABELS[ev.status] ?? ev.status,
  }));

  return order;
}

export function createOrderService(db) {
  function restoreOrderStock(orderId) {
    const items = db.prepare("SELECT product_id, quantity FROM order_items WHERE order_id = ?").all(orderId);
    const restoreStock = db.prepare(
      "UPDATE products SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    );
    for (const item of items) restoreStock.run(item.quantity, item.product_id);
  }

  function checkoutTransaction(cartId, checkoutData) {
    return inTransaction(db, () => {
      const cart = db.prepare("SELECT status, user_id FROM carts WHERE id = ?").get(cartId);
      if (!cart) throw new HttpError(404, "Carrinho não encontrado.");
      if (cart.status !== "active") throw new HttpError(409, "Este carrinho já foi finalizado.");

      let items = db.prepare(`
        SELECT p.id AS productId, p.name, p.price_cents AS priceCents,
          p.stock, p.active, ci.quantity, ci.selected
        FROM cart_items ci JOIN products p ON p.id = ci.product_id
        WHERE ci.cart_id = ?
      `).all(cartId);

      if (items.length === 0) throw new HttpError(400, "Não é possível finalizar um carrinho vazio.");

      if (checkoutData.selectedProductIds) {
        const selectedSet = new Set(checkoutData.selectedProductIds);
        items = items.filter((item) => selectedSet.has(item.productId));
      }

      if (items.length === 0) {
        throw new HttpError(400, "Selecione ao menos um produto no carrinho para finalizar a compra.");
      }

      for (const item of items) {
        if (!item.active) throw new HttpError(409, `O produto "${item.name}" não está disponível.`);
        if (item.stock < item.quantity) {
          throw new HttpError(409, `Estoque insuficiente para "${item.name}". Disponível: ${item.stock}.`);
        }
      }

      const orderId = randomUUID();
      const trackingToken = randomBytes(32).toString("hex");
      const totalCents = items.reduce((total, item) => {
        const subtotal = item.priceCents * item.quantity;
        if (!Number.isSafeInteger(subtotal) || !Number.isSafeInteger(total + subtotal)) {
          throw new HttpError(400, "O valor total do pedido excede o limite suportado.");
        }
        return total + subtotal;
      }, 0);

      db.prepare(`
        INSERT INTO orders (
          id, tracking_token_hash, user_id, customer_name, customer_email, shipping_address,
          address_snapshot_json, payment_method, payment_status, installments, card_last4,
          pix_receipt_url, status, total_cents
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        orderId,
        hashToken(trackingToken),
        checkoutData.userId,
        checkoutData.customerName,
        checkoutData.customerEmail,
        checkoutData.shippingAddress,
        checkoutData.addressSnapshot ? JSON.stringify(checkoutData.addressSnapshot) : null,
        checkoutData.paymentMethod,
        checkoutData.paymentStatus,
        checkoutData.installments,
        checkoutData.cardLast4,
        checkoutData.pixReceiptUrl,
        checkoutData.initialStatus,
        totalCents,
      );

      const insertItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, product_name, unit_price_cents, quantity)
        VALUES (?, ?, ?, ?, ?)
      `);
      const decreaseStock = db.prepare(
        "UPDATE products SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      );
      const removeCartItem = db.prepare("DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?");

      for (const item of items) {
        insertItem.run(orderId, item.productId, item.name, item.priceCents, item.quantity);
        decreaseStock.run(item.quantity, item.productId);
        removeCartItem.run(cartId, item.productId);
      }

      db.prepare(`
        INSERT INTO order_events (order_id, status, note, actor_role)
        VALUES (?, ?, ?, 'customer')
      `).run(orderId, checkoutData.initialStatus, checkoutData.initialNote);

      const remaining = db.prepare("SELECT COUNT(*) AS count FROM cart_items WHERE cart_id = ?").get(cartId);
      if (remaining.count === 0) {
        db.prepare("UPDATE carts SET status = 'checked_out' WHERE id = ?").run(cartId);
      }

      return { orderId, trackingToken };
    });
  }

  return {
    checkout(cartId, input, user = null) {
      const checkoutData = validateCheckout(db, input, user);
      const { orderId, trackingToken } = checkoutTransaction(cartId, checkoutData);
      return { ...getOrder(db, orderId, user?.id ?? null), trackingToken };
    },

    list({ status = null, paymentMethod = null } = {}) {
      let query = "SELECT id FROM orders";
      const conditions = [];
      const params = [];
      if (status) {
        conditions.push("status = ?");
        params.push(status);
      }
      if (paymentMethod) {
        conditions.push("payment_method = ?");
        params.push(paymentMethod);
      }
      if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(" AND ")}`;
      }
      query += " ORDER BY created_at DESC";
      const orders = db.prepare(query).all(...params);
      return orders.map(({ id }) => getOrder(db, id));
    },

    listForUser(userId) {
      const orders = db.prepare(
        "SELECT id FROM orders WHERE user_id = ? ORDER BY created_at DESC",
      ).all(userId);
      return orders.map(({ id }) => getOrder(db, id, userId));
    },

    track(id, token) {
      if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
        throw new HttpError(401, "Código de acompanhamento inválido.");
      }
      const order = db.prepare("SELECT tracking_token_hash FROM orders WHERE id = ?").get(id);
      if (!order) throw new HttpError(404, "Pedido não encontrado.");
      const expected = Buffer.from(order.tracking_token_hash, "hex");
      const actual = Buffer.from(hashToken(token), "hex");
      if (!timingSafeEqual(expected, actual)) {
        throw new HttpError(401, "Código de acompanhamento inválido.");
      }
      return getOrder(db, id);
    },

    reviewPayment(id, input) {
      const decision = input?.decision;
      if (!["approve", "reject"].includes(decision)) {
        throw new HttpError(400, "Informe a decisão: 'approve' ou 'reject'.");
      }

      inTransaction(db, () => {
        const order = db.prepare("SELECT status, payment_method FROM orders WHERE id = ?").get(id);
        if (!order) throw new HttpError(404, "Pedido não encontrado.");
        if (order.payment_method !== "pix") {
          throw new HttpError(409, "Apenas pedidos via Pix passam por análise de comprovante.");
        }
        if (order.status !== "awaiting_payment_approval") {
          throw new HttpError(409, "Este pagamento já foi analisado.");
        }

        if (decision === "approve") {
          db.prepare(`
            UPDATE orders
            SET payment_status = 'approved', status = 'approved', updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(id);
          db.prepare(`
            INSERT INTO order_events (order_id, status, note, actor_role)
            VALUES (?, 'approved', 'Comprovante Pix aprovado pela vendedora.', 'seller')
          `).run(id);
        } else {
          const reason = typeof input.reason === "string" ? input.reason.trim() : "";
          const contactPhone = typeof input.contactPhone === "string" ? input.contactPhone.trim() : "";
          if (!reason) {
            throw new HttpError(400, "Informe o motivo da recusa do comprovante.");
          }
          if (!contactPhone) {
            throw new HttpError(400, "Informe o telefone de contato para esclarecimentos.");
          }

          restoreOrderStock(id);
          db.prepare(`
            UPDATE orders
            SET payment_status = 'rejected', status = 'rejected',
                rejection_reason = ?, rejection_contact_phone = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(reason, contactPhone, id);
          db.prepare(`
            INSERT INTO order_events (order_id, status, note, actor_role)
            VALUES (?, 'rejected', ?, 'seller')
          `).run(id, `Pagamento recusado: ${reason}. Telefone para contato: ${contactPhone}`);
        }
      });

      return getOrder(db, id);
    },

    updateStatus(id, status, options = {}) {
      if (typeof status !== "string" || !Object.hasOwn(ORDER_TRANSITIONS, status)) {
        throw new HttpError(400, "Status de pedido inválido.");
      }

      inTransaction(db, () => {
        const order = db.prepare("SELECT status, retry_in_days FROM orders WHERE id = ?").get(id);
        if (!order) throw new HttpError(404, "Pedido não encontrado.");
        if (!ORDER_TRANSITIONS[order.status].includes(status)) {
          throw new HttpError(
            409,
            `Não é possível alterar o pedido de "${ORDER_STATUS_LABELS[order.status] ?? order.status}" para "${ORDER_STATUS_LABELS[status] ?? status}".`,
          );
        }

        let retryInDays = null;
        if (status === "delivery_failed") {
          if (options.retryInDays !== undefined && options.retryInDays !== null) {
            if (!Number.isSafeInteger(options.retryInDays) || options.retryInDays < 1) {
              throw new HttpError(400, "Informe em quantos dias será feita a nova tentativa (mínimo 1 dia).");
            }
            retryInDays = options.retryInDays;
          } else {
            throw new HttpError(400, "Após entrega mal sucedida, informe em quantos dias será feita uma nova tentativa.");
          }
        } else if (order.status === "delivery_failed" && status === "on_the_way") {
          retryInDays = options.retryInDays ?? order.retry_in_days ?? null;
        }

        if (status === "cancelled" || status === "rejected") {
          restoreOrderStock(id);
        }

        db.prepare(`
          UPDATE orders
          SET status = ?, retry_in_days = COALESCE(?, retry_in_days), updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(status, retryInDays, id);

        let note = typeof options.note === "string" && options.note.trim()
          ? options.note.trim()
          : `Status atualizado para ${ORDER_STATUS_LABELS[status] ?? status}.`;

        if (status === "delivery_failed" && retryInDays) {
          note = `Entrega mal sucedida. Nova tentativa prevista em ${retryInDays} ${retryInDays === 1 ? "dia" : "dias"}.`;
        } else if (order.status === "delivery_failed" && status === "on_the_way") {
          note = "Nova tentativa de entrega a caminho.";
        }

        db.prepare(`
          INSERT INTO order_events (order_id, status, note, retry_in_days, actor_role)
          VALUES (?, ?, ?, ?, 'seller')
        `).run(id, status, note, retryInDays);
      });

      return getOrder(db, id);
    },
  };
}
