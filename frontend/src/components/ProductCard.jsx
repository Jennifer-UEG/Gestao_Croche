import { useEffect, useState } from "react";
import { ShoppingCart, Star } from "lucide-react";
import { formatCents } from "../utils/format.js";

export function ProductCard({ product, onOpenDetail, onAddToCart, adding }) {
  const images = product.images?.length ? product.images : ["/api/demo-art/outros/1.svg"];
  const [photoIdx, setPhotoIdx] = useState(0);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    if (!hovering || images.length <= 1) {
      setPhotoIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setPhotoIdx((prev) => (prev + 1) % images.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [hovering, images.length]);

  const soldOut = product.stock <= 0;

  return (
    <article
      className="card product-card"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <div
        className={`product-media ${soldOut ? "sold-out" : ""}`}
        onClick={() => onOpenDetail(product.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onOpenDetail(product.id);
        }}
        title="Clique para ampliar fotos e ver detalhes"
      >
        <img src={images[photoIdx]} alt={product.name} />
        <span className="category-chip">{product.category}</span>

        {soldOut && (
          <div className="sold-out-overlay">
            <span className="sold-out-pill">Esgotado</span>
          </div>
        )}

        {images.length > 1 && (
          <div className="photo-dots" aria-hidden="true">
            {images.map((_, index) => (
              <span key={index} className={`photo-dot ${index === photoIdx ? "active" : ""}`} />
            ))}
          </div>
        )}
      </div>

      <div className="product-body">
        <h3
          className="product-title"
          style={{ cursor: "pointer" }}
          onClick={() => onOpenDetail(product.id)}
        >
          {product.name}
        </h3>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
          <span className="product-price">{formatCents(product.priceCents)}</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: "0.82rem", color: "var(--espresso)" }}>
            <Star size={14} fill={product.reviewCount ? "#7C3AED" : "none"} color="#7C3AED" />
            {product.reviewCount > 0 ? `${product.averageRating} (${product.reviewCount})` : "Novo"}
          </span>
        </div>

        <div style={{ fontSize: "0.8rem", color: soldOut ? "var(--terracotta)" : "var(--text-muted)" }}>
          {soldOut ? "Produto esgotado" : `${product.stock} em estoque`}
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={soldOut || adding}
          onClick={() => onAddToCart(product)}
          style={{ marginTop: "auto", width: "100%" }}
        >
          <ShoppingCart size={15} />
          {soldOut ? "Esgotado" : adding ? "Adicionando..." : "Adicionar ao carrinho"}
        </button>
      </div>
    </article>
  );
}
