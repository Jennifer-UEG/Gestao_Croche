import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createDatabase } from "../src/database.js";

const adminApiKey = "test-admin-key-that-is-at-least-32-chars";
let db;
let api;
let uploadsDir;

before(() => {
  uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), "croche-uploads-"));
  db = createDatabase(":memory:");
  api = request(createApp({ db, adminApiKey, uploadsDir }));
});

after(() => {
  db.close();
  fs.rmSync(uploadsDir, { recursive: true, force: true });
});

async function login(email, password) {
  const res = await api.post("/api/auth/login").send({ email, password }).expect(200);
  return res.body;
}

test("auth roles, profile update, and seller permission enforcement", async () => {
  const seller = await login("vendedora@croche.com", "croche123");
  const customer = await login("cliente@croche.com", "croche123");

  assert.equal(seller.user.role, "seller");
  assert.equal(customer.user.role, "customer");

  // Customer cannot create products
  await api
    .post("/api/products")
    .set("Authorization", `Bearer ${customer.token}`)
    .send({ name: "Top Teste", priceCents: 5000, stock: 2, category: "Top" })
    .expect(403);

  // Seller can create product with up to 3 images, > 3 rejected
  await api
    .post("/api/products")
    .set("Authorization", `Bearer ${seller.token}`)
    .send({
      name: "Top Inválido",
      priceCents: 5000,
      stock: 2,
      category: "Top",
      images: ["a", "b", "c", "d"],
    })
    .expect(400);

  const created = await api
    .post("/api/products")
    .set("Authorization", `Bearer ${seller.token}`)
    .send({
      name: "Vestido Floral",
      description: "Algodão macio",
      priceCents: 18000,
      stock: 5,
      category: "Vestido",
      images: ["/api/demo-art/vestido/1.svg", "/api/demo-art/vestido/2.svg"],
    })
    .expect(201);

  assert.equal(created.body.category, "Vestido");
  assert.equal(created.body.images.length, 2);

  // Profile update
  const updated = await api
    .patch("/api/auth/me")
    .set("Authorization", `Bearer ${customer.token}`)
    .send({ name: "Ana Beatriz Silva", avatarUrl: "/uploads/avatar.png" })
    .expect(200);
  assert.equal(updated.body.name, "Ana Beatriz Silva");
  assert.equal(updated.body.avatarUrl, "/uploads/avatar.png");
});

test("catalog fuzzy search, category filter, sorting, and 12-per-page pagination", async () => {
  const seller = await login("vendedora@croche.com", "croche123");

  for (let i = 1; i <= 14; i++) {
    await api
      .post("/api/products")
      .set("Authorization", `Bearer ${seller.token}`)
      .send({
        name: `Amigurumi Bichinho ${i}`,
        priceCents: 4000 + i * 500,
        stock: i,
        category: "Amigurumi",
        images: ["/api/demo-art/amigurumi/1.svg"],
      })
      .expect(201);
  }

  const page1 = await api.get("/api/products?paginated=true&page=1&categories=Amigurumi").expect(200);
  assert.equal(page1.body.items.length, 12);
  assert.equal(page1.body.total, 14);
  assert.equal(page1.body.totalPages, 2);

  const page2 = await api.get("/api/products?paginated=true&page=2&categories=Amigurumi").expect(200);
  assert.equal(page2.body.items.length, 2);

  // Approximate/partial search without full name
  const fuzzy = await api.get("/api/products?search=amigurmi").expect(200);
  assert.ok(fuzzy.body.length >= 14);

  // Sort by price ascending
  const sorted = await api.get("/api/products?categories=Amigurumi&sort=price_asc").expect(200);
  assert.ok(sorted.body[0].priceCents <= sorted.body[1].priceCents);
});

test("customer addresses limit of 5 and in-route warning", async () => {
  const reg = await api
    .post("/api/auth/register")
    .send({ name: "Lucas Teste", email: "lucas@example.com", password: "password123" })
    .expect(201);

  const token = reg.body.token;

  const createdIds = [];
  for (let i = 1; i <= 5; i++) {
    const res = await api
      .post("/api/addresses")
      .set("Authorization", `Bearer ${token}`)
      .send({
        label: `Endereço ${i}`,
        street: "Rua das Flores",
        number: `${i * 10}`,
        noNumber: false,
        zipCode: "01310-100",
        state: "SP",
        city: "São Paulo",
        neighborhood: "Centro",
      })
      .expect(201);
    createdIds.push(res.body.address.id);
  }

  // 6th address blocked
  await api
    .post("/api/addresses")
    .set("Authorization", `Bearer ${token}`)
    .send({
      street: "Rua Extra",
      noNumber: true,
      zipCode: "01310-100",
      state: "SP",
      city: "São Paulo",
      neighborhood: "Centro",
    })
    .expect(409);

  // Delete one and add new
  await api.delete(`/api/addresses/${createdIds[0]}`).set("Authorization", `Bearer ${token}`).expect(204);
  const newAddr = await api
    .post("/api/addresses")
    .set("Authorization", `Bearer ${token}`)
    .send({
      street: "Rua Sem Número",
      noNumber: true,
      zipCode: "01310-200",
      state: "SP",
      city: "São Paulo",
      neighborhood: "Jardins",
    })
    .expect(201);
  assert.equal(newAddr.body.address.noNumber, true);
  assert.equal(newAddr.body.address.number, "S/N");
});

test("partial cart checkout, Pix reject restores stock, Pix approve, delivery retry, and reviews", async () => {
  const seller = await login("vendedora@croche.com", "croche123");
  const customer = await login("cliente@croche.com", "croche123");

  const p1 = (await api.post("/api/products").set("Authorization", `Bearer ${seller.token}`).send({
    name: "Bolsa Praia",
    priceCents: 15000,
    stock: 3,
    category: "Bolsa",
  }).expect(201)).body;

  const p2 = (await api.post("/api/products").set("Authorization", `Bearer ${seller.token}`).send({
    name: "Naninha Estrela",
    priceCents: 8000,
    stock: 4,
    category: "Naninha",
  }).expect(201)).body;

  // Upload mock receipt
  const receiptUpload = await api
    .post("/api/uploads")
    .set("Authorization", `Bearer ${customer.token}`)
    .send({
      kind: "receipt",
      mimeType: "image/png",
      filename: "comprovante.png",
      dataBase64: Buffer.from("fake-png-bytes").toString("base64"),
    })
    .expect(201);
  assert.ok(receiptUpload.body.url.startsWith("/uploads/"));

  // Get customer's cart and add both items
  const cart = (await api.get("/api/carts/me").set("Authorization", `Bearer ${customer.token}`).expect(200)).body;
  await api.post(`/api/carts/${cart.id}/items`).send({ productId: p1.id, quantity: 2 }).expect(200);
  await api.post(`/api/carts/${cart.id}/items`).send({ productId: p2.id, quantity: 1 }).expect(200);

  // Unselect p2, checkout ONLY p1 via Pix
  const addrRes = await api.get("/api/addresses").set("Authorization", `Bearer ${customer.token}`).expect(200);
  const addressId = addrRes.body.addresses[0].id;

  const pixOrder = (await api
    .post(`/api/carts/${cart.id}/checkout`)
    .set("Authorization", `Bearer ${customer.token}`)
    .send({
      addressId,
      paymentMethod: "pix",
      pixReceiptUrl: receiptUpload.body.url,
      selectedProductIds: [p1.id],
    })
    .expect(201)).body;

  assert.equal(pixOrder.status, "awaiting_payment_approval");
  assert.equal(pixOrder.items.length, 1);
  assert.equal((await api.get(`/api/products/${p1.id}`)).body.stock, 1);

  // Unselected p2 stays in cart
  const cartAfter = (await api.get(`/api/carts/${cart.id}`).expect(200)).body;
  assert.equal(cartAfter.items.length, 1);
  assert.equal(cartAfter.items[0].productId, p2.id);

  // Seller rejects Pix payment without reason -> 400
  await api
    .post(`/api/orders/${pixOrder.id}/payment-review`)
    .set("Authorization", `Bearer ${seller.token}`)
    .send({ decision: "reject" })
    .expect(400);

  // Seller rejects Pix payment with reason + contactPhone -> stock restored!
  const rejected = (await api
    .post(`/api/orders/${pixOrder.id}/payment-review`)
    .set("Authorization", `Bearer ${seller.token}`)
    .send({
      decision: "reject",
      reason: "Valor divergente no comprovante",
      contactPhone: "(11) 99482-3100",
    })
    .expect(200)).body;
  assert.equal(rejected.status, "rejected");
  assert.equal(rejected.rejectionReason, "Valor divergente no comprovante");
  assert.equal((await api.get(`/api/products/${p1.id}`)).body.stock, 3);

  // Customer now buys p2 with Credit Card (3x) -> auto-approved, no CVV stored
  const cardOrder = (await api
    .post(`/api/carts/${cart.id}/checkout`)
    .set("Authorization", `Bearer ${customer.token}`)
    .send({
      addressId,
      paymentMethod: "card",
      installments: 3,
      cardLast4: "4242",
      selectedProductIds: [p2.id],
    })
    .expect(201)).body;
  assert.equal(cardOrder.status, "approved");
  assert.equal(cardOrder.installments, 3);

  // Advance order through Portuguese lifecycle + failed delivery + retry
  await api.patch(`/api/orders/${cardOrder.id}/status`).set("Authorization", `Bearer ${seller.token}`)
    .send({ status: "preparing" }).expect(200);
  // Cannot regress back to approved!
  await api.patch(`/api/orders/${cardOrder.id}/status`).set("Authorization", `Bearer ${seller.token}`)
    .send({ status: "approved" }).expect(409);

  await api.patch(`/api/orders/${cardOrder.id}/status`).set("Authorization", `Bearer ${seller.token}`)
    .send({ status: "in_progress" }).expect(200);
  await api.patch(`/api/orders/${cardOrder.id}/status`).set("Authorization", `Bearer ${seller.token}`)
    .send({ status: "on_the_way" }).expect(200);

  // While on_the_way, editing address returns warning
  const editAddr = await api
    .patch(`/api/addresses/${addressId}`)
    .set("Authorization", `Bearer ${customer.token}`)
    .send({
      label: "Casa",
      street: "Rua Nova",
      number: "100",
      noNumber: false,
      zipCode: "01310-100",
      state: "SP",
      city: "São Paulo",
      neighborhood: "Bela Vista",
    })
    .expect(200);
  assert.ok(editAddr.body.warning.includes("pedido em rota"));

  // Mark delivery_failed (requires retryInDays)
  await api.patch(`/api/orders/${cardOrder.id}/status`).set("Authorization", `Bearer ${seller.token}`)
    .send({ status: "delivery_failed" }).expect(400);
  await api.patch(`/api/orders/${cardOrder.id}/status`).set("Authorization", `Bearer ${seller.token}`)
    .send({ status: "delivery_failed", retryInDays: 2 }).expect(200);

  // Cannot review before delivered
  await api.post("/api/reviews").set("Authorization", `Bearer ${customer.token}`)
    .send({ orderId: cardOrder.id, productId: p2.id, rating: 5 }).expect(409);

  // Retry delivery -> on_the_way -> delivered
  await api.patch(`/api/orders/${cardOrder.id}/status`).set("Authorization", `Bearer ${seller.token}`)
    .send({ status: "on_the_way" }).expect(200);
  const delivered = (await api.patch(`/api/orders/${cardOrder.id}/status`).set("Authorization", `Bearer ${seller.token}`)
    .send({ status: "delivered" }).expect(200)).body;

  assert.ok(delivered.events.some((ev) => ev.status === "delivery_failed" && ev.retryInDays === 2));

  // Customer submits 0-5 star review
  const reviewRes = await api
    .post("/api/reviews")
    .set("Authorization", `Bearer ${customer.token}`)
    .send({
      orderId: cardOrder.id,
      productId: p2.id,
      rating: 4,
      comment: "Muito macia e linda!",
      attachments: [receiptUpload.body.url],
    })
    .expect(201);
  assert.equal(reviewRes.body.totalCount, 1);

  const productWithReviews = (await api.get(`/api/products/${p2.id}`).expect(200)).body;
  assert.equal(productWithReviews.reviews.length, 1);
  assert.equal(productWithReviews.averageRating, 4);
});

test("SAC ticket creation and seller reply", async () => {
  const seller = await login("vendedora@croche.com", "croche123");
  const customer = await login("cliente@croche.com", "croche123");

  const ticket = (await api
    .post("/api/sac")
    .set("Authorization", `Bearer ${customer.token}`)
    .send({
      type: "question",
      subject: "Prazo de encomenda",
      message: "Vocês fazem peças sob medida?",
    })
    .expect(201)).body;

  const replied = (await api
    .patch(`/api/sac/${ticket.id}/reply`)
    .set("Authorization", `Bearer ${seller.token}`)
    .send({ reply: "Sim! Entre em contato pelo WhatsApp com suas medidas." })
    .expect(200)).body;

  assert.equal(replied.status, "answered");
  assert.ok(replied.sellerReply.includes("WhatsApp"));
});
