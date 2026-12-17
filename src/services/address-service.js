import { randomUUID } from "node:crypto";
import { HttpError } from "../errors.js";

const MAX_ADDRESSES = 5;

function toAddress(row) {
  return {
    id: row.id,
    label: row.label,
    street: row.street,
    number: row.number,
    noNumber: Boolean(row.no_number),
    complement: row.complement,
    reference: row.reference,
    zipCode: row.zip_code,
    state: row.state,
    city: row.city,
    neighborhood: row.neighborhood,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function validateAddress(input) {
  const required = [
    ["street", "Informe o logradouro."],
    ["zipCode", "Informe o CEP."],
    ["state", "Informe o estado."],
    ["city", "Informe a cidade."],
    ["neighborhood", "Informe o bairro."],
  ];

  const data = {};
  for (const [field, message] of required) {
    if (typeof input[field] !== "string" || !input[field].trim()) {
      throw new HttpError(400, message);
    }
    data[field] = input[field].trim();
  }

  const noNumber = Boolean(input.noNumber);
  const number = typeof input.number === "string" ? input.number.trim() : "";
  if (!noNumber && !number) {
    throw new HttpError(400, "Informe o número ou marque a opção 'sem número'.");
  }

  return {
    label: typeof input.label === "string" ? input.label.trim() : "",
    street: data.street,
    number: noNumber ? "S/N" : number,
    noNumber: noNumber ? 1 : 0,
    complement: typeof input.complement === "string" ? input.complement.trim() : "",
    reference: typeof input.reference === "string" ? input.reference.trim() : "",
    zipCode: data.zipCode,
    state: data.state.toUpperCase().slice(0, 2),
    city: data.city,
    neighborhood: data.neighborhood,
  };
}

export function formatAddressText(addr) {
  const parts = [
    `${addr.street}, ${addr.noNumber ? "sem número" : addr.number}`,
    addr.complement || null,
    addr.neighborhood,
    `${addr.city}/${addr.state}`,
    `CEP ${addr.zipCode}`,
    addr.reference ? `Ref.: ${addr.reference}` : null,
  ].filter(Boolean);
  return parts.join(" - ");
}

export function createAddressService(db) {
  function hasOrderInRoute(userId) {
    const activeRoute = db.prepare(`
      SELECT id FROM orders
      WHERE user_id = ? AND status IN ('on_the_way', 'shipped')
      LIMIT 1
    `).get(userId);
    return Boolean(activeRoute);
  }

  return {
    list(userId) {
      const rows = db.prepare("SELECT * FROM addresses WHERE user_id = ? ORDER BY created_at ASC").all(userId);
      return {
        addresses: rows.map(toAddress),
        maxAddresses: MAX_ADDRESSES,
        hasOrderInRoute: hasOrderInRoute(userId),
      };
    },

    create(userId, input) {
      const countRow = db.prepare("SELECT COUNT(*) AS count FROM addresses WHERE user_id = ?").get(userId);
      if (countRow.count >= MAX_ADDRESSES) {
        throw new HttpError(409, "Limite de 5 endereços atingido. Exclua um endereço existente para cadastrar outro.");
      }

      const fields = validateAddress(input);
      const id = randomUUID();
      db.prepare(`
        INSERT INTO addresses (
          id, user_id, label, street, number, no_number, complement, reference, zip_code, state, city, neighborhood
        ) VALUES (
          @id, @userId, @label, @street, @number, @noNumber, @complement, @reference, @zipCode, @state, @city, @neighborhood
        )
      `).run({ id, userId, ...fields });

      const row = db.prepare("SELECT * FROM addresses WHERE id = ?").get(id);
      return { address: toAddress(row), hasOrderInRoute: hasOrderInRoute(userId) };
    },

    update(userId, addressId, input) {
      const existing = db.prepare("SELECT * FROM addresses WHERE id = ? AND user_id = ?").get(addressId, userId);
      if (!existing) throw new HttpError(404, "Endereço não encontrado.");

      const fields = validateAddress(input);
      db.prepare(`
        UPDATE addresses
        SET label = @label, street = @street, number = @number, no_number = @noNumber,
            complement = @complement, reference = @reference, zip_code = @zipCode,
            state = @state, city = @city, neighborhood = @neighborhood, updated_at = CURRENT_TIMESTAMP
        WHERE id = @id AND user_id = @userId
      `).run({ id: addressId, userId, ...fields });

      const row = db.prepare("SELECT * FROM addresses WHERE id = ?").get(addressId);
      const inRoute = hasOrderInRoute(userId);
      return {
        address: toAddress(row),
        hasOrderInRoute: inRoute,
        warning: inRoute
          ? "Você possui um pedido em rota. A alteração do endereço salvo não será repassada ao entregador."
          : null,
      };
    },

    remove(userId, addressId) {
      const result = db.prepare("DELETE FROM addresses WHERE id = ? AND user_id = ?").run(addressId, userId);
      if (result.changes === 0) throw new HttpError(404, "Endereço não encontrado.");
    },
  };
}
