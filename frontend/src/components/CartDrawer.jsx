import { useEffect, useState } from "react";
import { Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import { formatCents } from "../utils/format.js";

export function CartDrawer({
  cart,
  onClose,
  onSelectAll,
  onUpdateItem,
  onRemoveItem,
  onProceedToCheckout,
}) {
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    onSelectAll();
  }, [onSelectAll]);

  const items = cart?.items || [];
  const selectedItems = items.filter((item) => item.selected);
  const selectedTotalCents = selectedItems.reduce((sum, item) => sum + item.subtotalCents, 0);

  async function handleQty(item, delta) {
    const nextQty = item.quantity + delta;
    if (nextQty < 1) return;
    if (delta > 0 && nextQty > item.stock) {
      setError(`Quantidade máxima disponível em estoque para "${item.name}": ${item.stock}.`);
      return;
    }
    setError("");
    setBusyId(item.productId);
    try {
      await onUpdateItem(item.productId, { quantity: nextQty });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggle(item) {
    setError("");
    setBusyId(item.productId);
    try {
      await onUpdateItem(item.productId, { selected: !item.selected });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(item) {
    setError("");
    setBusyId(item.productId);
    try {
      await onRemoveItem(item.productId);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            padding: "18px 20px",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "var(--pine)",
            color: "#FFFFFF",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ShoppingCart size={20} color="#6EE7B7" />
            <h2 style={{ color: "#FFFFFF", fontSize: "1.2rem" }}>Meu Carrinho</h2>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose} aria-label="Fechar carrinho">
            <X size={16} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 18 }}>
          {error && <div className="alert alert-error" style={{ marginBottom: 12 }}>{error}</div>}

          {items.length === 0 ? (
            <div style={{ textAlign: "center", padding: "64px 20px", color: "var(--text-muted)" }}>
              <ShoppingCart size={54} color="#7C3AED" strokeWidth={1.5} style={{ marginBottom: 12 }} />
              <p style={{ margin: 0, fontWeight: 600, color: "var(--pine)" }}>
                Nenhum produto foi adicionado ao carrinho.
              </p>
              <p style={{ margin: "6px 0 0", fontSize: "0.88rem" }}>
                Explore o catálogo e adicione suas peças favoritas de crochê.
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p style={{ margin: "0 0 4px", fontSize: "0.84rem", color: "var(--text-muted)" }}>
                Marque os itens que deseja incluir nesta compra. Itens desmarcados permanecem salvos no carrinho.
              </p>
              {items.map((item) => (
                <div
                  key={item.productId}
                  className="card"
                  style={{
                    padding: 12,
                    display: "flex",
                    gap: 12,
                    alignItems: "center",
                    opacity: item.selected ? 1 : 0.65,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={item.selected}
                    disabled={busyId === item.productId}
                    onChange={() => handleToggle(item)}
                    aria-label={`Selecionar ${item.name}`}
                    style={{ accentColor: "var(--emerald)", width: 18, height: 18, cursor: "pointer" }}
                  />

                  <img
                    src={item.images?.[0] || "/api/demo-art/outros/1.svg"}
                    alt={item.name}
                    style={{ width: 62, height: 62, objectFit: "cover", borderRadius: 10, background: "var(--bg-warm)" }}
                  />

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: "0.94rem", color: "var(--pine)" }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                      Unit.: {formatCents(item.priceCents)} • Estoque: {item.stock}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8, gap: 8 }}>
                      <div style={{ display: "inline-flex", alignItems: "center", border: "1px solid var(--border)", borderRadius: 8 }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ padding: "4px 8px", border: "none", background: "transparent" }}
                          disabled={item.quantity <= 1 || busyId === item.productId}
                          onClick={() => handleQty(item, -1)}
                          aria-label="Diminuir quantidade"
                        >
                          <Minus size={14} />
                        </button>
                        <span style={{ padding: "0 10px", fontWeight: 700, fontSize: "0.9rem" }}>
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ padding: "4px 8px", border: "none", background: "transparent" }}
                          disabled={item.quantity >= item.stock || busyId === item.productId}
                          onClick={() => handleQty(item, 1)}
                          aria-label="Aumentar quantidade"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <strong style={{ color: "var(--forest)", fontSize: "0.95rem" }}>
                        {formatCents(item.subtotalCents)}
                      </strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => handleRemove(item)}
                    disabled={busyId === item.productId}
                    title="Remover do carrinho"
                    style={{ color: "var(--terracotta)", borderColor: "#EBC3D0" }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div style={{ padding: 18, borderTop: "1px solid var(--border)", background: "var(--bg-warm)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem", color: "var(--text-muted)", marginBottom: 8 }}>
              <span>{selectedItems.length} de {items.length} produto(s) selecionado(s)</span>
              <span>Clique no total para finalizar</span>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={selectedItems.length === 0}
              onClick={() => onProceedToCheckout(selectedItems, selectedTotalCents)}
              style={{
                width: "100%",
                justifyContent: "space-between",
                padding: "14px 18px",
                fontSize: "1.05rem",
              }}
            >
              <span>Total da compra • Finalizar</span>
              <span>{formatCents(selectedTotalCents)}</span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
