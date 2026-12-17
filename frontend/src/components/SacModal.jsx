import { useEffect, useState } from "react";
import { Headphones, Send, X } from "lucide-react";
import { apiRequest } from "../api.js";
import { formatDateTime } from "../utils/format.js";

export function SacModal({ token, store, onClose }) {
  const [type, setType] = useState("question");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [tickets, setTickets] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadTickets() {
    try {
      const data = await apiRequest("/api/sac/mine", { token });
      setTickets(data);
    } catch {
      // Ignore if unavailable
    }
  }

  useEffect(() => {
    loadTickets();
  }, [token]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await apiRequest("/api/sac", {
        method: "POST",
        token,
        body: { type, subject, message },
      });
      setSubject("");
      setMessage("");
      setSuccess("Mensagem enviada ao SAC! Responderemos em breve.");
      await loadTickets();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Headphones size={22} color="var(--purple)" />
            <h2 style={{ fontSize: "1.35rem" }}>SAC — Dúvidas e Reclamações</h2>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: "0 0 14px", color: "var(--text-muted)", fontSize: "0.9rem" }}>
          Canais diretos: <strong>{store.email}</strong> • WhatsApp/Telefone: <strong>{store.phone}</strong> •{" "}
          Instagram: <strong>{store.instagram}</strong>
        </p>

        {error && <div className="alert alert-error" style={{ marginBottom: 12 }}>{error}</div>}
        {success && <div className="alert alert-success" style={{ marginBottom: 12 }}>{success}</div>}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 22 }}>
          <div style={{ display: "grid", gridTemplateColumns: "180px 1fr", gap: 12 }}>
            <div className="field">
              <label htmlFor="sac-type">Tipo</label>
              <select
                id="sac-type"
                className="select"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="question">Dúvida</option>
                <option value="complaint">Reclamação</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="sac-subject">Assunto</label>
              <input
                id="sac-subject"
                className="input"
                type="text"
                placeholder="Ex.: Prazo de entrega ou dúvida sobre tamanho"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="sac-message">Mensagem</label>
            <textarea
              id="sac-message"
              className="textarea"
              rows={3}
              placeholder="Escreva sua dúvida ou reclamação detalhadamente..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send size={16} /> {submitting ? "Enviando..." : "Enviar para o SAC"}
            </button>
          </div>
        </form>

        <h3 style={{ fontSize: "1.1rem", marginBottom: 10 }}>Meus atendimentos anteriores</h3>
        {tickets.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Você ainda não abriu nenhuma solicitação de SAC.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {tickets.map((ticket) => (
              <div key={ticket.id} className="card" style={{ padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 6 }}>
                  <strong>
                    [{ticket.type === "complaint" ? "Reclamação" : "Dúvida"}] {ticket.subject}
                  </strong>
                  <span className={`status-badge ${ticket.status === "answered" ? "status-approved" : "status-preparing"}`}>
                    {ticket.status === "answered" ? "Respondido" : "Em análise"}
                  </span>
                </div>
                <p style={{ margin: "0 0 6px", fontSize: "0.9rem" }}>{ticket.message}</p>
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                  Enviado em {formatDateTime(ticket.createdAt)}
                </div>
                {ticket.sellerReply && (
                  <div className="alert alert-success" style={{ marginTop: 10 }}>
                    <div>
                      <strong>Resposta da loja:</strong> {ticket.sellerReply}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
