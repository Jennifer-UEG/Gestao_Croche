import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { ALLOWED_UPLOAD_MIME_TYPES, MAX_UPLOAD_BYTES } from "../constants.js";
import { HttpError } from "../errors.js";

const MIME_TO_EXT = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
};

export function createUploadService(uploadsDir) {
  fs.mkdirSync(uploadsDir, { recursive: true });

  return {
    saveBase64({ kind = "image", mimeType, dataBase64, filename }) {
      const allowed = ALLOWED_UPLOAD_MIME_TYPES[kind];
      if (!allowed) {
        throw new HttpError(400, "Tipo de upload inválido.");
      }

      let rawBase64 = typeof dataBase64 === "string" ? dataBase64.trim() : "";
      let detectedMime = typeof mimeType === "string" ? mimeType.trim().toLowerCase() : "";

      const dataUrlMatch = /^data:([^;]+);base64,(.+)$/s.exec(rawBase64);
      if (dataUrlMatch) {
        detectedMime = detectedMime || dataUrlMatch[1].toLowerCase();
        rawBase64 = dataUrlMatch[2];
      }

      if (!allowed.includes(detectedMime)) {
        throw new HttpError(
          400,
          kind === "receipt"
            ? "Comprovante inválido. Envie JPG, PNG, WebP ou PDF."
            : "Formato de imagem inválido. Envie JPG, PNG, WebP ou SVG.",
        );
      }

      if (!rawBase64) {
        throw new HttpError(400, "Arquivo vazio.");
      }

      const buffer = Buffer.from(rawBase64, "base64");
      if (buffer.length === 0) {
        throw new HttpError(400, "Conteúdo do arquivo inválido.");
      }
      if (buffer.length > MAX_UPLOAD_BYTES) {
        throw new HttpError(400, "O arquivo excede o limite máximo de 5 MB.");
      }

      const ext = MIME_TO_EXT[detectedMime] ?? "bin";
      const safeName = `${randomUUID()}.${ext}`;
      fs.writeFileSync(path.join(uploadsDir, safeName), buffer);

      return {
        url: `/uploads/${safeName}`,
        mimeType: detectedMime,
        size: buffer.length,
        originalName: typeof filename === "string" ? filename : safeName,
      };
    },
  };
}
