export const PRODUCT_CATEGORIES = [
  "Vestido",
  "Boné",
  "Roupas para bebê",
  "Naninha",
  "Amigurumi",
  "Top",
  "Bolsa",
  "Outros",
];

export const ORDER_STATUS_LABELS = {
  awaiting_payment_approval: "Aguardando aprovação",
  approved: "Pedido aprovado",
  rejected: "Pedido recusado",
  preparing: "Pedido em preparação",
  in_progress: "Pedido em andamento",
  on_the_way: "Pedido a caminho",
  delivered: "Pedido entregue",
  delivery_failed: "Entrega mal sucedida",
  cancelled: "Pedido cancelado",
  // Legacy statuses from initial API
  pending: "Aguardando confirmação",
  confirmed: "Pedido aprovado",
  in_production: "Pedido em preparação",
  ready_for_shipment: "Pedido em andamento",
  shipped: "Pedido a caminho",
};

export const ORDER_TRANSITIONS = {
  awaiting_payment_approval: ["approved", "rejected", "cancelled"],
  approved: ["preparing", "cancelled"],
  preparing: ["in_progress"],
  in_progress: ["on_the_way"],
  on_the_way: ["delivered", "delivery_failed"],
  delivery_failed: ["on_the_way"],
  delivered: [],
  rejected: [],
  cancelled: [],
  // Legacy transitions preserved for backward compatibility
  pending: ["confirmed", "cancelled"],
  confirmed: ["in_production", "cancelled"],
  in_production: ["ready_for_shipment"],
  ready_for_shipment: ["shipped"],
  shipped: ["delivered"],
};

export const ALLOWED_UPLOAD_MIME_TYPES = {
  image: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"],
  receipt: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
};

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export const STORE_INFO = {
  name: "Fio & Encanto Crochê",
  tagline: "Peças artesanais feitas ponto a ponto com carinho",
  email: "contato@fioeencanto.com.br",
  phone: "(11) 99482-3100",
  whatsapp: "(11) 99482-3100",
  instagram: "@fioeencanto.croche",
  hours: "Seg a Sex, 09h às 18h",
  pixKey: "contato@fioeencanto.com.br",
};
