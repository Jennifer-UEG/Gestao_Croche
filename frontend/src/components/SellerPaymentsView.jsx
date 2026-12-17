import { useCallback, useEffect, useState } from "react";
import { Check, ExternalLink, FileText, X, XCircle } from "lucide-react";
import { apiRequest } from "../api.js";
import { formatCents, formatDateTime } from "../utils/format.js";

export function SellerPaymentsView({ token }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [contactPhone, setContactPhone] = useState("(11) 99482-3100");
  const [busyId, setBusyId] = useState(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/api/orders?paymentMethod=pix", { token });
      setOrders(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  async function handleApprove(orderId) {
    setError("");
    setBusyId(orderId);
    try {
      await apiRequest(`/api/orders/${orderId}/payment-review`, {
        method: "POST",
        token,
        body: { decision: "approve" },
      });
      await loadPayments();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectSubmit(event) {
    event.preventDefault();
    if (!rejectTarget) return;
    setError("");
    setBusyId(rejectTarget.id);
    try {
      await apiRequest(`/api/orders/${rejectTarget.id}/payment-review`, {
        method: "POST",
        token,
        body: { decision: "reject", reason, contactPhone },
      });
      setRejectTarget(null);
      setReason("");
      await loadPayments();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const pendingOrders = orders.filter((o) => o.status === "awaiting_payment_approval");
  const reviewedOrders = orders.filter((o) => o.status !== "awaiting_payment_approval");

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: "1.9rem" }}>Análise de Pagamentos Pix</h1>
        <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>
          Consulte os comprovantes Pix enviados pelos clientes para aprovar ou recusar pedidos.
        </p>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      <h2 style={{ fontSize: "1.25rem", marginBottom: 12 }}>
        Aguardando análise ({pendingOrders.length})
      </h2>

      {loading ? (
        <div className="card" style={{ padding: 20 }}>Carregando comprovantes...</div>
      ) : pendingOrders.length === 0 ? (
        <div className="card" style={{ padding: 24, color: "var(--text-muted)", marginBottom: 24 }}>
          Nenhum comprovante Pix pendente no momento.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 28 }}>
          {pendingOrders.map((order) => (
            <div key={order.id} className="card" style={{ padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
                <div>
                  <strong style={{ fontSize: "1.05rem" }}>
                    Pedido #{order.id.slice(0, 8)} — {order.customerName}
                  </strong>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                    {order.customerEmail} • {formatDateTime(order.createdAt)}
                  </div>
                </div>
                <strong style={{ fontSize: "1.2rem", color: "var(--forest)" }}>
                  {formatCents(order.totalCents)}
                </strong>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
                {order.pixReceiptUrl ? (
                  <a
                    href={order.pixReceiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline btn-sm"
                  >
                    <FileText size={15} /> Visualizar comprovante <ExternalLink size={14} />
                  </a>
                ) : (
                  <span style={{ color: "var(--terracotta)" }}>Sem comprovante anexado</span>
                )}

                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={busyId === order.id}
                    onClick={() => {
                      setRejectTarget(order);
                      setReason("");
                    }}
                  >
                    <XCircle size={15} /> Recusar comprovante
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busyId === order.id}
                    onClick={() => handleApprove(order.id)}
                  >
                    <Check size={15} /> Aprovar pagamento
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 style={{ fontSize: "1.25rem", marginBottom: 12 }}>Histórico de comprovantes Pix</h2>
      {reviewedOrders.length === 0 ? (
        <div className="card" style={{ padding: 20, color: "var(--text-muted)" }}>
          Nenhum pagamento analisado anteriormente.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {reviewedOrders.map((order) => (
            <div key={order.id} className="card" style={{ padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <strong>#{order.id.slice(0, 8)} • {order.customerName}</strong>
                <div style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                  {formatCents(order.totalCents)} • {formatDateTime(order.createdAt)}
                </div>
                {order.rejectionReason && (
                  <div style={{ fontSize: "0.84rem", color: "var(--terracotta)" }}>
                    Motivo da recusa: {order.rejectionReason} (Contato: {order.rejectionContactPhone})
                  </div>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {order.pixReceiptUrl && (
                  <a href={order.pixReceiptUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                    Comprovante
                  </a>
                )}
                <span className={`status-badge status-${order.status}`}>{order.statusLabel}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {rejectTarget && (
        <div className="modal-backdrop" onClick={() => setRejectTarget(null)}>
          <div className="modal-panel narrow" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h2 style={{ fontSize: "1.25rem" }}>Recusar Comprovante Pix</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setRejectTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: "0 0 14px", fontSize: "0.9rem", color: "var(--text-muted)" }}>
              O cliente receberá o motivo da recusa e o telefone informado, e o estoque dos produtos será devolvido.
            </p>
            <form onSubmit={handleRejectSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="field">
                <label htmlFor="reject-reason">Motivo da recusa</label>
                <textarea
                  id="reject-reason"
                  className="textarea"
                  rows={3}
                  placeholder="Ex.: Comprovante ilegível ou valor diferente do pedido"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="reject-phone">Telefone de contato para esclarecimentos</label>
                <input
                  id="reject-phone"
                  className="input"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setRejectTarget(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-danger" disabled={busyId === rejectTarget.id}>
                  Confirmar recusa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
