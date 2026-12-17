import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import { apiRequest } from "../api.js";
import { ProductCard } from "./ProductCard.jsx";
import { ProductDetailModal } from "./ProductDetailModal.jsx";

export function CatalogView({ categories, onAddToCart }) {
  const [search, setSearch] = useState("");
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addingId, setAddingId] = useState(null);
  const [detailProductId, setDetailProductId] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        paginated: "true",
        page: String(page),
        pageSize: "12",
        sort,
      });
      if (search.trim()) params.set("search", search.trim());
      if (selectedCategories.length > 0) params.set("categories", selectedCategories.join(","));

      const data = await apiRequest(`/api/products?${params.toString()}`);
      setItems(data.items || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, sort, search, selectedCategories]);

  useEffect(() => {
    const debounce = setTimeout(loadProducts, 180);
    return () => clearTimeout(debounce);
  }, [loadProducts]);

  function toggleCategory(cat) {
    setPage(1);
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    );
  }

  async function handleAdd(product) {
    setAddingId(product.id);
    try {
      await onAddToCart(product);
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: "1.9rem" }}>Catálogo Artesanal</h1>
          <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>
            Passe o mouse sobre um produto para ver mais fotos ou clique para ampliar e conferir avaliações.
          </p>
        </div>
        <span style={{ fontSize: "0.9rem", color: "var(--forest)", fontWeight: 600 }}>
          {total} {total === 1 ? "peça encontrada" : "peças encontradas"}
        </span>
      </div>

      <div className="catalog-layout">
        <aside className="card filters-sidebar">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <SlidersHorizontal size={18} color="var(--purple)" />
            <h2 style={{ fontSize: "1.15rem" }}>Filtros</h2>
          </div>

          <div className="field" style={{ marginBottom: 16 }}>
            <label htmlFor="catalog-search">Buscar por nome</label>
            <div style={{ position: "relative" }}>
              <Search
                size={16}
                color="#675588"
                style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }}
              />
              <input
                id="catalog-search"
                className="input"
                style={{ paddingLeft: 34 }}
                type="search"
                placeholder="Ex.: vest, amigurmi, bolsa..."
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
              />
            </div>
          </div>

          <div className="field" style={{ marginBottom: 18 }}>
            <label htmlFor="catalog-sort">Ordenar por</label>
            <select
              id="catalog-sort"
              className="select"
              value={sort}
              onChange={(e) => {
                setPage(1);
                setSort(e.target.value);
              }}
            >
              <option value="newest">Mais novos</option>
              <option value="price_asc">Menor preço</option>
              <option value="price_desc">Maior preço</option>
              <option value="best_selling">Mais vendidos</option>
            </select>
          </div>

          <div>
            <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--espresso)", marginBottom: 8 }}>
              Categorias
            </div>
            <div className="category-list">
              {categories.map((cat) => (
                <label key={cat} className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(cat)}
                    onChange={() => toggleCategory(cat)}
                  />
                  <span>{cat}</span>
                </label>
              ))}
            </div>
          </div>

          {(search || selectedCategories.length > 0 || sort !== "newest") && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ marginTop: 16, width: "100%" }}
              onClick={() => {
                setSearch("");
                setSelectedCategories([]);
                setSort("newest");
                setPage(1);
              }}
            >
              Limpar filtros
            </button>
          )}
        </aside>

        <section>
          {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

          {loading ? (
            <div className="card" style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>
              Carregando peças do catálogo...
            </div>
          ) : items.length === 0 ? (
            <div className="card" style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>
              Nenhum produto encontrado com esses filtros.
            </div>
          ) : (
            <>
              <div className="catalog-grid">
                {items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onOpenDetail={setDetailProductId}
                    onAddToCart={handleAdd}
                    adding={addingId === product.id}
                  />
                ))}
              </div>

              <div className="pagination-bar">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Página anterior"
                >
                  <ArrowLeft size={16} /> Anterior
                </button>
                <span style={{ fontSize: "0.92rem", fontWeight: 600, color: "var(--pine)" }}>
                  Página {page} de {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Próxima página"
                >
                  Próxima <ArrowRight size={16} />
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      {detailProductId && (
        <ProductDetailModal
          productId={detailProductId}
          onClose={() => setDetailProductId(null)}
          onAddToCart={onAddToCart}
        />
      )}
    </div>
  );
}
