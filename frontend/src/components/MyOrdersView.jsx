import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Package, Star, Upload, X } from "lucide-react";
import { apiRequest, uploadFile } from "../api.js";
import { formatCents, formatDateTime } from "../utils/format.js";

function ReviewModal({ token, orderId, item, onClose, onSubmitted }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleAttach(event) {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;
    if (attachments.length + files.length > 3) {
      setError("Você pode anexar no máximo 3 imagens na avaliação.");
      return;
    }
    setError("");
    setUploading(true);
    try {
      const urls = [];
      for (const file of files) {
        const uploaded = await uploadFile(file, "image", token);
        urls.push(uploaded.url);
      }
      setAttachments((prev) => [...prev, ...urls]);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await apiRequest("/api/reviews", {
        method: "POST",
        token,
        body: {
          orderId,
          productId: item.productId,
          rating: Number(rating),
          comment,
          attachments,
        },
      });
      await onSubmitted();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel narrow" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h2 style={{ fontSize: "1.3rem" }}>Avaliar {item.name}</h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: 12 }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="field">
            <label>Nota (0 a 5 estrelas)</label>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              {[0, 1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`btn btn-sm ${rating === value ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setRating(value)}
                >
                  <Star size={14} fill={value > 0 ? "currentColor" : "none"} />
                  {value}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="rev-comment">Descrição (opcional)</label>
            <textarea
              id="rev-comment"
              className="textarea"
              rows={3}
              placeholder="Conte como foi sua experiência com a peça..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Anexar fotos (opcional, até 3)</label>
            <label className="btn btn-outline btn-sm" style={{ width: "fit-content", cursor: "pointer" }}>
              <Upload size={15} /> {uploading ? "Enviando..." : "Adicionar imagem"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                style={{ display: "none" }}
                onChange={handleAttach}
              />
            </label>
            {attachments.length > 0 && (
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                {attachments.map((url, idx) => (
                  <img
                    key={idx}
                    src={url}
                    alt={`Anexo ${idx + 1}`}
                    style={{ width: 60, height: 60, objectFit: "cover", borderRadius: 8, border: "1px solid var(--border)" }}
                  />
                ))}
              </div>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={submitting || uploading}>
              {submitting ? "Enviando..." : "Enviar avaliação"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function MyOrdersView({ token }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewTarget, setReviewTarget] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/api/orders/mine", { token });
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

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: "1.9rem" }}>Meus Pedidos</h1>
        <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>
          Acompanhe pedidos em andamento, histórico de tentativas de entrega e avalie peças entregues.
        </p>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      {loading ? (
        <div className="card" style={{ padding: 28 }}>Carregando seus pedidos...</div>
      ) : orders.length === 0 ? (
        <div className="card" style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>
          <Package size={44} color="#7C3AED" style={{ marginBottom: 8 }} />
          <p style={{ margin: 0 }}>Você ainda não realizou nenhum pedido.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {orders.map((order) => (
            <article key={order.id} className="card" style={{ padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                    Pedido #{order.id.slice(0, 8)} • {formatDateTime(order.createdAt)}
                  </div>
                  <div style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--pine)", marginTop: 2 }}>
                    Total: {formatCents(order.totalCents)} ({order.paymentMethod === "pix" ? "Pix" : `Cartão ${order.installments}×`})
                  </div>
                </div>
                <span className={`status-badge status-${order.status}`}>
                  {order.statusLabel}
                </span>
              </div>

              {order.status === "rejected" && (
                <div className="alert alert-error" style={{ marginBottom: 14 }}>
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong>Pagamento recusado:</strong> {order.rejectionReason}
                    <br />
                    Telefone para esclarecimentos: <strong>{order.rejectionContactPhone}</strong>
                  </div>
                </div>
              )}

              {order.status === "delivery_failed" && order.retryInDays && (
                <div className="alert alert-warning" style={{ marginBottom: 14 }}>
                  <Clock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    Entrega mal sucedida. Nova tentativa prevista em{" "}
                    <strong>{order.retryInDays} {order.retryInDays === 1 ? "dia" : "dias"}</strong>.
                  </div>
                </div>
              )}

              <div style={{ fontSize: "0.88rem", color: "var(--text-muted)", marginBottom: 12 }}>
                <strong>Entrega em:</strong> {order.shippingAddress}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
                {order.items.map((item) => (
                  <div
                    key={item.productId}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      padding: 10,
                      borderRadius: 10,
                      background: "var(--bg)",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <img
                        src={item.image || "/api/demo-art/outros/1.svg"}
                        alt={item.name}
                        style={{ width: 46, height: 46, objectFit: "cover", borderRadius: 8 }}
                      />
                      <div>
                        <div style={{ fontWeight: 600 }}>{item.quantity}× {item.name}</div>
                        <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                          {formatCents(item.unitPriceCents)} cada
                        </div>
                      </div>
                    </div>

                    {order.status === "delivered" && (
                      item.reviewed ? (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.84rem", color: "var(--forest)", fontWeight: 600 }}>
                          <CheckCircle2 size={15} /> Avaliado
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setReviewTarget({ orderId: order.id, item })}
                        >
                          <Star size={14} /> Avaliar produto
                        </button>
                      )
                    )}
                  </div>
                ))}
              </div>

              {order.events?.length > 0 && (
                <details style={{ fontSize: "0.86rem" }}>
                  <summary style={{ cursor: "pointer", fontWeight: 600, color: "var(--forest)" }}>
                    Histórico do pedido ({order.events.length})
                  </summary>
                  <ul style={{ margin: "10px 0 0", paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6 }}>
                    {order.events.map((ev) => (
                      <li key={ev.id}>
                        <strong>{ev.statusLabel}</strong> ({formatDateTime(ev.createdAt)}): {ev.note}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </article>
          ))}
        </div>
      )}

      {reviewTarget && (
        <ReviewModal
          token={token}
          orderId={reviewTarget.orderId}
          item={reviewTarget.item}
          onClose={() => setReviewTarget(null)}
          onSubmitted={loadOrders}
        />
      )}
    </div>
  );
}
