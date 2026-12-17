import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ShoppingCart, Star, X } from "lucide-react";
import { apiRequest } from "../api.js";
import { formatCents, formatDateTime } from "../utils/format.js";

function StarsDisplay({ rating }) {
  return (
    <span style={{ display: "inline-flex", gap: 2 }} aria-label={`${rating} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={15}
          color="#7C3AED"
          fill={star <= rating ? "#7C3AED" : "none"}
        />
      ))}
    </span>
  );
}

export function ProductDetailModal({ productId, onClose, onAddToCart }) {
  const [product, setProduct] = useState(null);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPhotoIdx(0);
    apiRequest(`/api/products/${productId}`)
      .then((data) => {
        if (active) setProduct(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId]);

  const images = product?.images?.length ? product.images : ["/api/demo-art/outros/1.svg"];
  const soldOut = (product?.stock ?? 0) <= 0;

  function prevPhoto() {
    setPhotoIdx((prev) => (prev - 1 + images.length) % images.length);
  }

  function nextPhoto() {
    setPhotoIdx((prev) => (prev + 1) % images.length);
  }

  async function handleAdd() {
    if (!product || soldOut) return;
    setAdding(true);
    try {
      await onAddToCart(product);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <span className="status-badge status-approved">{product?.category || "Produto"}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        {loading && <p>Carregando detalhes do produto...</p>}
        {error && <div className="alert alert-error">{error}</div>}

        {product && !loading && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 24 }}>
              <div>
                <div
                  style={{
                    position: "relative",
                    aspectRatio: "1 / 1",
                    borderRadius: 14,
                    overflow: "hidden",
                    background: "var(--bg-warm)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <img
                    src={images[photoIdx]}
                    alt={`${product.name} - foto ${photoIdx + 1}`}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      filter: soldOut ? "grayscale(100%)" : "none",
                      opacity: soldOut ? 0.65 : 1,
                    }}
                  />
                  {soldOut && (
                    <div className="sold-out-overlay">
                      <span className="sold-out-pill">Esgotado</span>
                    </div>
                  )}

                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={prevPhoto}
                        aria-label="Foto anterior"
                        style={{
                          position: "absolute",
                          left: 10,
                          top: "50%",
                          transform: "translateY(-50%)",
                          width: 38,
                          height: 38,
                          borderRadius: "50%",
                          border: "none",
                          background: "rgba(33, 51, 43, 0.8)",
                          color: "#FFFFFF",
                          display: "grid",
                          placeItems: "center",
                        }}
                      >
                        <ChevronLeft size={20} />
                      </button>
                      <button
                        type="button"
                        onClick={nextPhoto}
                        aria-label="Próxima foto"
                        style={{
                          position: "absolute",
                          right: 10,
                          top: "50%",
                          transform: "translateY(-50%)",
                          width: 38,
                          height: 38,
                          borderRadius: "50%",
                          border: "none",
                          background: "rgba(33, 51, 43, 0.8)",
                          color: "#FFFFFF",
                          display: "grid",
                          placeItems: "center",
                        }}
                      >
                        <ChevronRight size={20} />
                      </button>
                    </>
                  )}
                </div>

                {images.length > 1 && (
                  <div style={{ display: "flex", gap: 8, marginTop: 10, justifyContent: "center" }}>
                    {images.map((src, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPhotoIdx(idx)}
                        style={{
                          width: 58,
                          height: 58,
                          padding: 0,
                          borderRadius: 8,
                          overflow: "hidden",
                          border: idx === photoIdx ? "2.5px solid var(--emerald)" : "1px solid var(--border)",
                          background: "var(--bg-warm)",
                        }}
                      >
                        <img src={src} alt={`Miniatura ${idx + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <h2 style={{ fontSize: "1.65rem" }}>{product.name}</h2>

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <StarsDisplay rating={Math.round(product.averageRating || 0)} />
                  <span style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
                    {product.reviewCount > 0
                      ? `${product.averageRating} (${product.reviewCount} ${product.reviewCount === 1 ? "avaliação" : "avaliações"})`
                      : "Sem avaliações ainda"}
                  </span>
                </div>

                <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--forest)" }}>
                  {formatCents(product.priceCents)}
                </div>

                <p style={{ margin: 0, color: "var(--text)", lineHeight: 1.6 }}>
                  {product.description || "Peça artesanal em crochê confeccionada manualmente."}
                </p>

                <div style={{ fontSize: "0.9rem", fontWeight: 600, color: soldOut ? "var(--terracotta)" : "var(--espresso)" }}>
                  {soldOut
                    ? "Esgotado no momento"
                    : `Disponível em estoque: ${product.stock} ${product.stock === 1 ? "unidade" : "unidades"}`}
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={soldOut || adding}
                  onClick={handleAdd}
                  style={{ marginTop: 8 }}
                >
                  <ShoppingCart size={18} />
                  {soldOut ? "Produto Esgotado" : adding ? "Adicionando..." : "Adicionar ao carrinho"}
                </button>
              </div>
            </div>

            <hr style={{ margin: "26px 0 20px", border: "none", borderTop: "1px solid var(--border)" }} />

            <section>
              <h3 style={{ fontSize: "1.2rem", marginBottom: 12 }}>Avaliações dos clientes</h3>
              {!product.reviews || product.reviews.length === 0 ? (
                <div className="card" style={{ padding: 16, background: "var(--bg-warm)", color: "var(--text-muted)" }}>
                  Ainda não há avaliações para este produto.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {product.reviews.map((rev) => (
                    <div key={rev.id} className="card" style={{ padding: 14 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                        <strong>{rev.customerName}</strong>
                        <StarsDisplay rating={rev.rating} />
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: 6 }}>
                        {formatDateTime(rev.createdAt)} • Nota: {rev.rating}/5
                      </div>
                      {rev.comment && <p style={{ margin: "0 0 8px", fontSize: "0.92rem" }}>{rev.comment}</p>}
                      {rev.attachments?.length > 0 && (
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {rev.attachments.map((url, idx) => (
                            <a key={idx} href={url} target="_blank" rel="noreferrer">
                              <img
                                src={url}
                                alt={`Anexo ${idx + 1}`}
                                style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 8, border: "1px solid var(--border)" }}
                              />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
