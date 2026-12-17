import { useCallback, useEffect, useState } from "react";
import { Headphones, Send } from "lucide-react";
import { apiRequest } from "../api.js";
import { formatDateTime } from "../utils/format.js";

export function SellerSacView({ token }) {
  const [tickets, setTickets] = useState([]);
  const [replies, setReplies] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest("/api/sac", { token });
      setTickets(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  async function handleReply(event, ticketId) {
    event.preventDefault();
    const reply = replies[ticketId] || "";
    setError("");
    setBusyId(ticketId);
    try {
      await apiRequest(`/api/sac/${ticketId}/reply`, {
        method: "PATCH",
        token,
        body: { reply },
      });
      await loadTickets();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: "1.9rem" }}>Atendimento SAC</h1>
        <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>
          Responda dúvidas e reclamações enviadas pelos clientes.
        </p>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      {loading ? (
        <div className="card" style={{ padding: 24 }}>Carregando atendimentos...</div>
      ) : tickets.length === 0 ? (
        <div className="card" style={{ padding: 32, textAlign: "center", color: "var(--text-muted)" }}>
          <Headphones size={40} color="#7C3AED" style={{ marginBottom: 8 }} />
          <p style={{ margin: 0 }}>Nenhuma mensagem de SAC recebida até o momento.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {tickets.map((ticket) => (
            <div key={ticket.id} className="card" style={{ padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 8 }}>
                <div>
                  <strong>
                    [{ticket.type === "complaint" ? "Reclamação" : "Dúvida"}] {ticket.subject}
                  </strong>
                  <div style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                    {ticket.customerName} ({ticket.customerEmail}) • {formatDateTime(ticket.createdAt)}
                  </div>
                </div>
                <span className={`status-badge ${ticket.status === "answered" ? "status-approved" : "status-preparing"}`}>
                  {ticket.status === "answered" ? "Respondido" : "Aberto"}
                </span>
              </div>

              <p style={{ margin: "0 0 12px" }}>{ticket.message}</p>

              {ticket.sellerReply ? (
                <div className="alert alert-success">
                  <div>
                    <strong>Sua resposta:</strong> {ticket.sellerReply}
                  </div>
                </div>
              ) : (
                <form onSubmit={(e) => handleReply(e, ticket.id)} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <input
                    className="input"
                    style={{ flex: 1, minWidth: 240 }}
                    placeholder="Escreva a resposta ao cliente..."
                    value={replies[ticket.id] || ""}
                    onChange={(e) => setReplies((prev) => ({ ...prev, [ticket.id]: e.target.value }))}
                    required
                  />
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busyId === ticket.id}>
                    <Send size={14} /> Responder
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
