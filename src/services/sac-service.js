import { randomUUID } from "node:crypto";
import { HttpError } from "../errors.js";

function toTicket(row) {
  return {
    id: row.id,
    userId: row.user_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    subject: row.subject,
    message: row.message,
    type: row.type,
    status: row.status,
    sellerReply: row.seller_reply ?? null,
    repliedAt: row.replied_at ?? null,
    createdAt: row.created_at,
  };
}

export function createSacService(db) {
  return {
    create(user, input) {
      const subject = typeof input.subject === "string" ? input.subject.trim() : "";
      const message = typeof input.message === "string" ? input.message.trim() : "";
      const type = input.type === "complaint" ? "complaint" : "question";

      const customerName = user?.name || (typeof input.customerName === "string" ? input.customerName.trim() : "");
      const customerEmail = user?.email || (typeof input.customerEmail === "string" ? input.customerEmail.trim().toLowerCase() : "");

      if (!customerName) throw new HttpError(400, "Informe seu nome.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
        throw new HttpError(400, "Informe um e-mail válido.");
      }
      if (subject.length < 3) throw new HttpError(400, "Informe o assunto do atendimento.");
      if (message.length < 5) throw new HttpError(400, "Descreva sua dúvida ou reclamação.");

      const id = randomUUID();
      db.prepare(`
        INSERT INTO sac_messages (id, user_id, customer_name, customer_email, subject, message, type)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(id, user?.id ?? null, customerName, customerEmail, subject, message, type);

      return toTicket(db.prepare("SELECT * FROM sac_messages WHERE id = ?").get(id));
    },

    listForCustomer(userId) {
      const rows = db.prepare(
        "SELECT * FROM sac_messages WHERE user_id = ? ORDER BY created_at DESC",
      ).all(userId);
      return rows.map(toTicket);
    },

    listAll() {
      const rows = db.prepare("SELECT * FROM sac_messages ORDER BY created_at DESC").all();
      return rows.map(toTicket);
    },

    reply(ticketId, replyText) {
      const reply = typeof replyText === "string" ? replyText.trim() : "";
      if (reply.length < 2) {
        throw new HttpError(400, "Escreva uma resposta para o atendimento.");
      }
      const existing = db.prepare("SELECT id FROM sac_messages WHERE id = ?").get(ticketId);
      if (!existing) throw new HttpError(404, "Atendimento SAC não encontrado.");

      db.prepare(`
        UPDATE sac_messages
        SET seller_reply = ?, status = 'answered', replied_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(reply, ticketId);

      return toTicket(db.prepare("SELECT * FROM sac_messages WHERE id = ?").get(ticketId));
    },
  };
}
