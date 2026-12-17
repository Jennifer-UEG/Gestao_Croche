import { randomUUID } from "node:crypto";
import { hashPassword, signAuthToken, verifyPassword } from "../auth.js";
import { HttpError } from "../errors.js";

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    avatarUrl: row.avatar_url ?? null,
    createdAt: row.created_at,
  };
}

function validateEmail(email) {
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw new HttpError(400, "Informe um e-mail válido.");
  }
  return email.trim().toLowerCase();
}

export function createUserService(db, authSecret) {
  return {
    register(input) {
      const name = typeof input.name === "string" ? input.name.trim() : "";
      if (name.length < 2) {
        throw new HttpError(400, "Informe seu nome completo (mínimo 2 caracteres).");
      }
      const email = validateEmail(input.email);
      const password = typeof input.password === "string" ? input.password : "";
      if (password.length < 6) {
        throw new HttpError(400, "A senha deve ter pelo menos 6 caracteres.");
      }

      const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
      if (existing) {
        throw new HttpError(409, "Já existe uma conta cadastrada com este e-mail.");
      }

      const id = randomUUID();
      db.prepare(`
        INSERT INTO users (id, name, email, password_hash, role)
        VALUES (?, ?, ?, ?, 'customer')
      `).run(id, name, email, hashPassword(password));

      const user = sanitizeUser(db.prepare("SELECT * FROM users WHERE id = ?").get(id));
      const token = signAuthToken({ sub: user.id, role: user.role }, authSecret);
      return { user, token };
    },

    login(input) {
      const email = validateEmail(input.email);
      const password = typeof input.password === "string" ? input.password : "";
      if (!password) {
        throw new HttpError(400, "Informe sua senha.");
      }

      const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
      if (!row || !verifyPassword(password, row.password_hash)) {
        throw new HttpError(401, "E-mail ou senha inválidos.");
      }

      const user = sanitizeUser(row);
      const token = signAuthToken({ sub: user.id, role: user.role }, authSecret);
      return { user, token };
    },

    getProfile(userId) {
      const row = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
      if (!row) throw new HttpError(404, "Usuário não encontrado.");
      return sanitizeUser(row);
    },

    updateProfile(userId, input) {
      const current = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
      if (!current) throw new HttpError(404, "Usuário não encontrado.");

      const updates = [];
      const params = { id: userId };

      if ("name" in input) {
        if (typeof input.name !== "string" || input.name.trim().length < 2) {
          throw new HttpError(400, "O nome deve ter pelo menos 2 caracteres.");
        }
        updates.push("name = @name");
        params.name = input.name.trim();
      }

      if ("avatarUrl" in input) {
        if (input.avatarUrl !== null && typeof input.avatarUrl !== "string") {
          throw new HttpError(400, "A foto de perfil deve ser uma URL válida ou nula.");
        }
        updates.push("avatar_url = @avatarUrl");
        params.avatarUrl = input.avatarUrl ? input.avatarUrl.trim() : null;
      }

      if (updates.length === 0) {
        throw new HttpError(400, "Informe ao menos um campo para atualizar.");
      }

      db.prepare(`UPDATE users SET ${updates.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = @id`).run(params);
      return this.getProfile(userId);
    },
  };
}
