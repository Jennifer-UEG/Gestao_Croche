import { useRef, useState } from "react";
import { MapPin, Pencil, Trash2, User, X } from "lucide-react";
import { uploadFile } from "../api.js";

export function ProfileModal({ user, token, onClose, onUpdateProfile, onGoToAddresses }) {
  const [name, setName] = useState(user?.name || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  async function handleAvatarChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const uploaded = await uploadFile(file, "image", token);
      setAvatarUrl(uploaded.url);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setFeedback("");
    setSaving(true);
    try {
      await onUpdateProfile({
        name,
        avatarUrl: avatarUrl || null,
      });
      setFeedback("Dados do perfil atualizados com sucesso!");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel narrow" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <h2 style={{ fontSize: "1.35rem" }}>Meu Perfil</h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 20 }}>
          <div style={{ position: "relative", width: 96, height: 96 }}>
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: "50%",
                background: "var(--emerald)",
                color: "#FFFFFF",
                display: "grid",
                placeItems: "center",
                overflow: "hidden",
                border: "3px solid var(--forest)",
              }}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <User size={40} />
              )}
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Editar foto de perfil"
              style={{
                position: "absolute",
                right: 0,
                bottom: 0,
                width: 32,
                height: 32,
                borderRadius: "50%",
                border: "2px solid #FFFFFF",
                background: "var(--pine)",
                color: "#FFFFFF",
                display: "grid",
                placeItems: "center",
              }}
            >
              <Pencil size={14} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: "none" }}
              onChange={handleAvatarChange}
            />
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center" }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <Pencil size={14} /> {uploading ? "Enviando..." : "Alterar foto (opcional)"}
            </button>
            {avatarUrl && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setAvatarUrl("")}
                title="Remover foto"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: 12 }}>{error}</div>}
        {feedback && <div className="alert alert-success" style={{ marginBottom: 12 }}>{feedback}</div>}

        <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="field">
            <label htmlFor="profile-name">Nome</label>
            <input
              id="profile-name"
              className="input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>E-mail</label>
            <input className="input" type="email" value={user?.email || ""} disabled />
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "space-between", flexWrap: "wrap", marginTop: 6 }}>
            {user?.role === "customer" && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  onClose();
                  onGoToAddresses();
                }}
              >
                <MapPin size={16} /> Gerenciar endereços
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
              {saving ? "Salvando..." : "Salvar perfil"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
