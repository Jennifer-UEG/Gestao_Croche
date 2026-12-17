import { useCallback, useEffect, useState } from "react";
import { Archive, Check, Pencil, Plus, Upload, X } from "lucide-react";
import { apiRequest, uploadFile } from "../api.js";
import { formatCents } from "../utils/format.js";

const EMPTY_PRODUCT = {
  name: "",
  priceReais: "",
  description: "",
  category: "Vestido",
  stock: "1",
  images: [],
};

export function SellerProductsView({ token, categories }) {
  const [products, setProducts] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest("/api/products?includeInactive=true", { token });
      setProducts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  function startEdit(product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      priceReais: (product.priceCents / 100).toFixed(2).replace(".", ","),
      description: product.description || "",
      category: product.category || "Outros",
      stock: String(product.stock),
      images: product.images || [],
    });
    setError("");
    setSuccess("");
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_PRODUCT);
  }

  async function handlePhotoUpload(event) {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;
    if (form.images.length + files.length > 3) {
      setError("Cada produto pode ter no máximo 3 fotos.");
      return;
    }
    setError("");
    setUploading(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const res = await uploadFile(file, "image", token);
        uploadedUrls.push(res.url);
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls].slice(0, 3) }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  function removePhoto(index) {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const normalizedPrice = Number(form.priceReais.replace(",", "."));
    const priceCents = Math.round(normalizedPrice * 100);
    const stock = Number(form.stock);

    if (!Number.isSafeInteger(priceCents) || priceCents <= 0) {
      setError("Informe um preço válido maior que zero.");
      return;
    }
    if (!Number.isSafeInteger(stock) || stock < 0) {
      setError("Informe um estoque válido (0 ou maior).");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        category: form.category,
        priceCents,
        stock,
        images: form.images,
      };
      if (editingId) {
        await apiRequest(`/api/products/${editingId}`, {
          method: "PATCH",
          token,
          body: payload,
        });
        setSuccess("Produto atualizado com sucesso!");
      } else {
        await apiRequest("/api/products", {
          method: "POST",
          token,
          body: payload,
        });
        setSuccess("Produto cadastrado no catálogo!");
      }
      resetForm();
      await loadProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(product) {
    setError("");
    try {
      await apiRequest(`/api/products/${product.id}`, {
        method: "PATCH",
        token,
        body: { active: !product.active },
      });
      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: "1.9rem" }}>Gestão de Produtos</h1>
        <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>
          Cadastre novas peças em crochê com até 3 fotos, gerencie estoque e categorias.
        </p>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}
      {success && <div className="alert alert-success" style={{ marginBottom: 16 }}>{success}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "minmax(300px, 400px) 1fr", gap: 24, alignItems: "start" }}>
        <section className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: "1.25rem", marginBottom: 14 }}>
            {editingId ? "Editar produto" : "Cadastrar novo produto"}
          </h2>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="field">
              <label htmlFor="prod-name">Nome do produto</label>
              <input
                id="prod-name"
                className="input"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div className="field">
                <label htmlFor="prod-price">Preço (R$)</label>
                <input
                  id="prod-price"
                  className="input"
                  placeholder="125,00"
                  value={form.priceReais}
                  onChange={(e) => setForm((f) => ({ ...f, priceReais: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="prod-stock">Estoque</label>
                <input
                  id="prod-stock"
                  className="input"
                  type="number"
                  min={0}
                  value={form.stock}
                  onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="prod-cat">Categoria</label>
              <select
                id="prod-cat"
                className="select"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="prod-desc">Descrição</label>
              <textarea
                id="prod-desc"
                className="textarea"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            <div className="field">
              <label>Fotos do produto ({form.images.length}/3)</label>
              {form.images.length < 3 && (
                <label className="btn btn-outline btn-sm" style={{ width: "fit-content", cursor: "pointer" }}>
                  <Upload size={15} /> {uploading ? "Enviando..." : "Enviar foto(s)"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/svg+xml"
                    multiple
                    style={{ display: "none" }}
                    onChange={handlePhotoUpload}
                  />
                </label>
              )}

              {form.images.length > 0 && (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 6 }}>
                  {form.images.map((url, idx) => (
                    <div key={idx} style={{ position: "relative", width: 72, height: 72 }}>
                      <img
                        src={url}
                        alt={`Foto ${idx + 1}`}
                        style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 10, border: "1px solid var(--border)" }}
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(idx)}
                        style={{
                          position: "absolute",
                          top: -6,
                          right: -6,
                          width: 22,
                          height: 22,
                          borderRadius: "50%",
                          border: "none",
                          background: "var(--terracotta)",
                          color: "#fff",
                          display: "grid",
                          placeItems: "center",
                        }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
              <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
                <Plus size={16} />
                {saving ? "Salvando..." : editingId ? "Salvar alterações" : "Cadastrar produto"}
              </button>
              {editingId && (
                <button type="button" className="btn btn-outline" onClick={resetForm}>
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ fontSize: "1.25rem" }}>Produtos cadastrados ({products.length})</h2>
          {loading ? (
            <div className="card" style={{ padding: 20 }}>Carregando produtos...</div>
          ) : (
            products.map((product) => (
              <div
                key={product.id}
                className="card"
                style={{
                  padding: 14,
                  display: "flex",
                  gap: 14,
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  opacity: product.active ? 1 : 0.65,
                }}
              >
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <img
                    src={product.images?.[0] || "/api/demo-art/outros/1.svg"}
                    alt={product.name}
                    style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 10, background: "var(--bg-warm)" }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, color: "var(--pine)" }}>{product.name}</div>
                    <div style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                      {product.category} • {formatCents(product.priceCents)} • Estoque:{" "}
                      <strong style={{ color: product.stock === 0 ? "var(--terracotta)" : "var(--forest)" }}>
                        {product.stock === 0 ? "Esgotado (0)" : product.stock}
                      </strong>
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => startEdit(product)}>
                    <Pencil size={14} /> Editar
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${product.active ? "btn-danger" : "btn-secondary"}`}
                    onClick={() => toggleActive(product)}
                  >
                    {product.active ? <Archive size={14} /> : <Check size={14} />}
                    {product.active ? "Desativar" : "Reativar"}
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
