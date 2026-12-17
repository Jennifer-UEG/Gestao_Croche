import { randomBytes, randomUUID } from "node:crypto";
import { hashPassword } from "./auth.js";

export function ensureDefaultUsers(db) {
  const existing = db.prepare("SELECT COUNT(*) AS count FROM users").get();
  if (existing.count > 0) return;

  const sellerId = "11111111-1111-4111-8111-111111111111";
  const customerId = "22222222-2222-4222-8222-222222222222";

  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role)
    VALUES (?, ?, ?, ?, ?)
  `).run(sellerId, "Maria Clara (Vendedora)", "vendedora@croche.com", hashPassword("croche123"), "seller");

  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role)
    VALUES (?, ?, ?, ?, ?)
  `).run(customerId, "Ana Beatriz", "cliente@croche.com", hashPassword("croche123"), "customer");

  db.prepare(`
    INSERT INTO addresses (
      id, user_id, label, street, number, no_number, complement, reference, zip_code, state, city, neighborhood
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    randomUUID(),
    customerId,
    "Casa",
    "Rua das Acácias",
    "245",
    0,
    "Apto 302",
    "Próximo à Praça das Flores",
    "01310-100",
    "SP",
    "São Paulo",
    "Bela Vista",
  );
}

const DEMO_PRODUCTS = [
  {
    id: "prod-vestido-verao",
    name: "Vestido Boho Girassol",
    description: "Vestido midi confeccionado à mão em fio 100% algodão mercerizado, com pontos vazados e caimento leve.",
    category: "Vestido",
    priceCents: 28900,
    stock: 4,
    images: ["/api/demo-art/vestido/1.svg", "/api/demo-art/vestido/2.svg", "/api/demo-art/vestido/3.svg"],
  },
  {
    id: "prod-vestido-praia",
    name: "Vestido Saída de Praia Brisa",
    description: "Modelo fresco com alças reguláveis e barrado artesanal em ponto abacaxi.",
    category: "Vestido",
    priceCents: 21500,
    stock: 3,
    images: ["/api/demo-art/vestido/2.svg", "/api/demo-art/vestido/1.svg"],
  },
  {
    id: "prod-bone-bucket",
    name: "Boné Bucket Margarida",
    description: "Chapéu estilo bucket estruturado em barbante ecológico com squares florais.",
    category: "Boné",
    priceCents: 9800,
    stock: 8,
    images: ["/api/demo-art/bone/1.svg", "/api/demo-art/bone/2.svg", "/api/demo-art/bone/3.svg"],
  },
  {
    id: "prod-bone-aba-curva",
    name: "Boné Urbano Ponto Pipoca",
    description: "Boné casual em fio de algodão encorpado, ajustável na parte posterior.",
    category: "Boné",
    priceCents: 11200,
    stock: 5,
    images: ["/api/demo-art/bone/2.svg", "/api/demo-art/bone/3.svg"],
  },
  {
    id: "prod-bebe-manta",
    name: "Conjunto Casaquinho & Sapatinho Bebê",
    description: "Fio antialérgico ultramacio ideal para recém-nascidos de 0 a 3 meses.",
    category: "Roupas para bebê",
    priceCents: 15900,
    stock: 6,
    images: ["/api/demo-art/bebe/1.svg", "/api/demo-art/bebe/2.svg", "/api/demo-art/bebe/3.svg"],
  },
  {
    id: "prod-bebe-macacao",
    name: "Jardineira Bebê Nuvem",
    description: "Jardineira confortável com botões de madeira natural e toque delicado.",
    category: "Roupas para bebê",
    priceCents: 17500,
    stock: 0,
    images: ["/api/demo-art/bebe/2.svg", "/api/demo-art/bebe/1.svg"],
  },
  {
    id: "prod-naninha-coelho",
    name: "Naninha Coelhinho Oliva",
    description: "Paninho acolhedor com bichinho em amigurumi e olhos bordados com segurança para bebês.",
    category: "Naninha",
    priceCents: 8900,
    stock: 10,
    images: ["/api/demo-art/naninha/1.svg", "/api/demo-art/naninha/2.svg", "/api/demo-art/naninha/3.svg"],
  },
  {
    id: "prod-naninha-urso",
    name: "Naninha Ursinho Mel",
    description: "Naninha hipoalergênica em tons terrosos suaves, lavável à mão.",
    category: "Naninha",
    priceCents: 9200,
    stock: 7,
    images: ["/api/demo-art/naninha/2.svg", "/api/demo-art/naninha/3.svg"],
  },
  {
    id: "prod-amigurumi-raposa",
    name: "Amigurumi Raposa da Floresta",
    description: "Boneco decorativo e afetivo feito em fio amigurumi 100% algodão com enchimento antialérgico.",
    category: "Amigurumi",
    priceCents: 13500,
    stock: 5,
    images: ["/api/demo-art/amigurumi/1.svg", "/api/demo-art/amigurumi/2.svg", "/api/demo-art/amigurumi/3.svg"],
  },
  {
    id: "prod-amigurumi-polvo",
    name: "Polvo Terapêutico Recém-Nascido",
    description: "Tentáculos em espiral pensados para acolher e acalmar bebês.",
    category: "Amigurumi",
    priceCents: 7800,
    stock: 9,
    images: ["/api/demo-art/amigurumi/2.svg", "/api/demo-art/amigurumi/1.svg"],
  },
  {
    id: "prod-top-aurora",
    name: "Top Cropped Aurora",
    description: "Top frente única com amarração nas costas e bojo forrado em algodão.",
    category: "Top",
    priceCents: 10500,
    stock: 6,
    images: ["/api/demo-art/top/1.svg", "/api/demo-art/top/2.svg", "/api/demo-art/top/3.svg"],
  },
  {
    id: "prod-top-square",
    name: "Top Granny Square Retrô",
    description: "Peça colorida com quadradinhos tradicionais da vovó e acabamento impecável.",
    category: "Top",
    priceCents: 11900,
    stock: 4,
    images: ["/api/demo-art/top/2.svg", "/api/demo-art/top/3.svg"],
  },
  {
    id: "prod-bolsa-tote",
    name: "Bolsa Tote Fio de Malha",
    description: "Bolsa estruturada espaçosa com alça reforçada e botão magnético interno.",
    category: "Bolsa",
    priceCents: 16900,
    stock: 5,
    images: ["/api/demo-art/bolsa/1.svg", "/api/demo-art/bolsa/2.svg", "/api/demo-art/bolsa/3.svg"],
  },
  {
    id: "prod-bolsa-tiracolo",
    name: "Bolsa Tiracolo Folha",
    description: "Bolsa transversal leve para o dia a dia, feita em cordão náutico.",
    category: "Bolsa",
    priceCents: 14200,
    stock: 3,
    images: ["/api/demo-art/bolsa/2.svg", "/api/demo-art/bolsa/1.svg"],
  },
  {
    id: "prod-outros-kit-porta-copos",
    name: "Kit 4 Porta-Copos Botânicos",
    description: "Conjunto artesanal para mesa posta em barbante cru e verde folha.",
    category: "Outros",
    priceCents: 5400,
    stock: 12,
    images: ["/api/demo-art/outros/1.svg", "/api/demo-art/outros/2.svg", "/api/demo-art/outros/3.svg"],
  },
];

export function seedDemoCatalog(db) {
  ensureDefaultUsers(db);

  const count = db.prepare("SELECT COUNT(*) AS count FROM products").get();
  if (count.count > 0) return;

  const insertProduct = db.prepare(`
    INSERT INTO products (id, name, description, category, images_json, price_cents, stock, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `);

  for (const item of DEMO_PRODUCTS) {
    insertProduct.run(
      item.id,
      item.name,
      item.description,
      item.category,
      JSON.stringify(item.images),
      item.priceCents,
      item.stock,
    );
  }

  // Seed one delivered order for demo customer so "Meus pedidos" and reviews work out of the box
  const customerId = "22222222-2222-4222-8222-222222222222";
  const deliveredOrderId = "33333333-3333-4333-8333-333333333333";

  db.prepare(`
    INSERT INTO orders (
      id, tracking_token_hash, user_id, customer_name, customer_email, shipping_address,
      payment_method, payment_status, installments, status, total_cents
    ) VALUES (?, ?, ?, ?, ?, ?, 'card', 'approved', 2, 'delivered', 26700)
  `).run(
    deliveredOrderId,
    randomBytes(32).toString("hex"),
    customerId,
    "Ana Beatriz",
    "cliente@croche.com",
    "Rua das Acácias, 245, Apto 302 - Bela Vista, São Paulo/SP, CEP 01310-100",
  );

  db.prepare(`
    INSERT INTO order_items (order_id, product_id, product_name, unit_price_cents, quantity)
    VALUES (?, 'prod-bolsa-tote', 'Bolsa Tote Fio de Malha', 16900, 1),
           (?, 'prod-bone-bucket', 'Boné Bucket Margarida', 9800, 1)
  `).run(deliveredOrderId, deliveredOrderId);

  const events = [
    ["approved", "Pagamento no cartão aprovado (2x sem juros).", "system"],
    ["preparing", "Peças separadas para conferência e embalagem.", "seller"],
    ["in_progress", "Embalagem artesanal finalizada.", "seller"],
    ["on_the_way", "Pedido saiu para entrega.", "seller"],
    ["delivered", "Pedido entregue ao destinatário.", "seller"],
  ];
  const insertEvent = db.prepare(`
    INSERT INTO order_events (order_id, status, note, actor_role) VALUES (?, ?, ?, ?)
  `);
  for (const [status, note, role] of events) {
    insertEvent.run(deliveredOrderId, status, note, role);
  }

  db.prepare(`
    INSERT INTO reviews (id, product_id, order_id, user_id, rating, comment, attachments_json)
    VALUES (?, 'prod-bone-bucket', ?, ?, 5, ?, '[]')
  `).run(
    randomUUID(),
    deliveredOrderId,
    customerId,
    "Acabamento maravilhoso e muito confortável! Chegou super bem embalado.",
  );
}
