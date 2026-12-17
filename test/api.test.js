import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createDatabase } from "../src/database.js";

const adminApiKey = "test-admin-key-that-is-at-least-32-chars";
let db;
let api;

before(() => {
  db = createDatabase(":memory:");
  api = request(createApp({ db, adminApiKey }));
});

after(() => db.close());

async function createProduct({ name = "Bolsa de crochê", stock = 3, priceCents = 12500 } = {}) {
  const response = await api.post("/api/products")
    .set("x-admin-api-key", adminApiKey)
    .send({ name, description: "Feita à mão", stock, priceCents });
  assert.equal(response.status, 201);
  return response.body;
}

test("admin key is required to manage products", async () => {
  const response = await api.post("/api/products")
    .send({ name: "Produto", priceCents: 5000, stock: 1 });
  assert.equal(response.status, 401);
});

test("malformed product payloads return a client error", async () => {
  const nonObject = await api.post("/api/products")
    .set("x-admin-api-key", adminApiKey)
    .send(null);
  assert.equal(nonObject.status, 400);

  const unsupportedField = await api.post("/api/products")
    .set("x-admin-api-key", adminApiKey)
    .send({ name: "Produto", priceCents: 5000, stock: 1, active: false });
  assert.equal(unsupportedField.status, 400);
});

test("checkout reserves stock, exposes tracking, and prevents overselling", async () => {
  const product = await createProduct({ stock: 2 });
  const cartResponse = await api.post("/api/carts").send({});
  const cartId = cartResponse.body.id;

  await api.post(`/api/carts/${cartId}/items`)
    .send({ productId: product.id, quantity: 2 })
    .expect(200);

  const checkout = await api.post(`/api/carts/${cartId}/checkout`)
    .send({
      customerName: "Ana",
      customerEmail: "ana@example.com",
      shippingAddress: "Rua das Flores, 10",
    })
    .expect(201);

  assert.equal(checkout.body.totalCents, 25000);
  assert.equal(checkout.body.items.length, 1);
  assert.equal((await api.get(`/api/products/${product.id}`)).body.stock, 0);

  const tracking = await api.get(`/api/orders/tracking/${checkout.body.id}`)
    .set("x-tracking-token", checkout.body.trackingToken)
    .expect(200);
  assert.equal(tracking.body.status, "pending");

  await api.get(`/api/orders/tracking/${checkout.body.id}`)
    .set("x-tracking-token", "0".repeat(64))
    .expect(401);

  const anotherCart = (await api.post("/api/carts").send({})).body.id;
  await api.post(`/api/carts/${anotherCart}/items`)
    .send({ productId: product.id, quantity: 1 })
    .expect(200);
  await api.post(`/api/carts/${anotherCart}/checkout`)
    .send({
      customerName: "Bia",
      customerEmail: "bia@example.com",
      shippingAddress: "Rua das Flores, 20",
    })
    .expect(409);
});

test("cancelling an eligible order restores inventory", async () => {
  const product = await createProduct({ stock: 2, name: "Amigurumi" });
  const cartId = (await api.post("/api/carts").send({})).body.id;
  await api.post(`/api/carts/${cartId}/items`).send({ productId: product.id, quantity: 1 });
  const checkout = await api.post(`/api/carts/${cartId}/checkout`).send({
    customerName: "Caio",
    customerEmail: "caio@example.com",
    shippingAddress: "Rua Um, 5",
  }).expect(201);

  await api.patch(`/api/orders/${checkout.body.id}/status`)
    .set("x-admin-api-key", adminApiKey)
    .send({ status: "cancelled" })
    .expect(200);

  assert.equal((await api.get(`/api/products/${product.id}`)).body.stock, 2);
});
