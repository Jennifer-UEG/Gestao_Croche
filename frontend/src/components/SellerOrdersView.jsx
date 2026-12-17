import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Clock, X } from "lucide-react";
import { apiRequest } from "../api.js";
import { formatCents, formatDateTime } from "../utils/format.js";

const NEXT_ACTIONS = {
  approved: [{ status: "preparing", label: "Mover para: Pedido em preparação" }],
  preparing: [{ status: "in_progress", label: "Mover para: Pedido em andamento" }],
  in_progress: [{ status: "on_the_way", label: "Mover para: Pedido a caminho" }],
  on_the_way: [
    { status: "delivered", label: "Marcar como: Pedido entregue" },
    { status: "delivery_failed", label: "Registrar: Entrega mal sucedida", danger: true },
  ],
  delivery_failed: [{ status: "on_the_way", label: "Nova tentativa: Pedido a caminho" }],
};

export function SellerOrdersView({ token }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [failedModalOrder, setFailedModalOrder] = useState(null);
  const [retryInDays, setRetryInDays] = useState("2");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/api/orders", { token });
      setOrders(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function advanceOrder(order, nextStatus, extra = {}) {
    if (nextStatus === "delivery_failed" && !extra.retryInDays) {
      setFailedModalOrder(order);
      setRetryInDays("2");
      return;
    }

    setError("");
    setBusyId(order.id);
    try {
      await apiRequest(`/api/orders/${order.id}/status`, {
        method: "PATCH",
        token,
        body: { status: nextStatus, ...extra },
      });
      setFailedModalOrder(null);
      await loadOrders();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: "1.9rem" }}>Gestão de Pedidos e Entregas</h1>
        <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>
          Atualize o andamento manual dos pedidos sem retroceder etapas e registre prazos para novas tentativas de entrega.
        </p>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      {loading ? (
        <div className="card" style={{ padding: 24 }}>Carregando pedidos...</div>
      ) : orders.length === 0 ? (
        <div className="card" style={{ padding: 24, color: "var(--text-muted)" }}>Nenhum pedido registrado.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {orders.map((order) => {
            const actions = NEXT_ACTIONS[order.status] || [];
            return (
              <article key={order.id} className="card" style={{ padding: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                      Pedido #{order.id.slice(0, 8)} • {formatDateTime(order.createdAt)}
                    </div>
                    <strong style={{ fontSize: "1.05rem" }}>
                      {order.customerName} ({order.customerEmail})
                    </strong>
                    <div style={{ fontSize: "0.88rem", color: "var(--forest)", fontWeight: 700 }}>
                      {formatCents(order.totalCents)} • {order.paymentMethod === "pix" ? "Pix" : `Cartão ${order.installments}×`}
                    </div>
                  </div>
                  <span className={`status-badge status-${order.status}`}>{order.statusLabel}</span>
                </div>

                <div style={{ fontSize: "0.88rem", color: "var(--text-muted)", marginBottom: 10 }}>
                  <strong>Endereço:</strong> {order.shippingAddress}
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                  {order.items.map((item) => (
                    <span
                      key={item.productId}
                      style={{
                        background: "var(--bg-warm)",
                        padding: "4px 10px",
                        borderRadius: 8,
                        fontSize: "0.84rem",
                        border: "1px solid var(--border)",
                      }}
                    >
                      {item.quantity}× {item.name}
                    </span>
                  ))}
                </div>

                {order.status === "delivery_failed" && order.retryInDays && (
                  <div className="alert alert-warning" style={{ marginBottom: 12 }}>
                    <Clock size={16} />
                    <span>
                      Nova tentativa prevista em <strong>{order.retryInDays} {order.retryInDays === 1 ? "dia" : "dias"}</strong>.
                    </span>
                  </div>
                )}

                {actions.length > 0 && (
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                    {actions.map((act) => (
                      <button
                        key={act.status}
                        type="button"
                        className={`btn btn-sm ${act.danger ? "btn-danger" : "btn-primary"}`}
                        disabled={busyId === order.id}
                        onClick={() => advanceOrder(order, act.status)}
                      >
                        <ArrowRight size={14} /> {act.label}
                      </button>
                    ))}
                  </div>
                )}

                {order.events?.length > 0 && (
                  <details style={{ fontSize: "0.84rem" }}>
                    <summary style={{ cursor: "pointer", color: "var(--forest)", fontWeight: 600 }}>
                      Histórico de status ({order.events.length})
                    </summary>
                    <ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>
                      {order.events.map((ev) => (
                        <li key={ev.id}>
                          <strong>{ev.statusLabel}</strong> ({formatDateTime(ev.createdAt)}): {ev.note}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </article>
            );
          })}
        </div>
      )}

      {failedModalOrder && (
        <div className="modal-backdrop" onClick={() => setFailedModalOrder(null)}>
          <div className="modal-panel narrow" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h2 style={{ fontSize: "1.25rem" }}>Registrar Entrega Mal Sucedida</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setFailedModalOrder(null)}>
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                advanceOrder(failedModalOrder, "delivery_failed", { retryInDays: Number(retryInDays) });
              }}
              style={{ display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div className="field">
                <label htmlFor="retry-days">Em quantos dias será feita uma nova tentativa?</label>
                <input
                  id="retry-days"
                  className="input"
                  type="number"
                  min={1}
                  max={30}
                  value={retryInDays}
                  onChange={(e) => setRetryInDays(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setFailedModalOrder(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-danger" disabled={busyId === failedModalOrder.id}>
                  Confirmar registro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
