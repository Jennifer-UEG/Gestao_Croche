import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { apiRequest } from "../api.js";

const EMPTY_FORM = {
  label: "",
  street: "",
  number: "",
  noNumber: false,
  complement: "",
  reference: "",
  zipCode: "",
  state: "",
  city: "",
  neighborhood: "",
};

export function AddressesView({ token }) {
  const [addresses, setAddresses] = useState([]);
  const [maxAddresses, setMaxAddresses] = useState(5);
  const [hasOrderInRoute, setHasOrderInRoute] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [success, setSuccess] = useState("");

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest("/api/addresses", { token });
      setAddresses(data.addresses || []);
      setMaxAddresses(data.maxAddresses || 5);
      setHasOrderInRoute(Boolean(data.hasOrderInRoute));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  function startEdit(addr) {
    setEditingId(addr.id);
    setForm({
      label: addr.label || "",
      street: addr.street || "",
      number: addr.noNumber ? "" : addr.number || "",
      noNumber: Boolean(addr.noNumber),
      complement: addr.complement || "",
      reference: addr.reference || "",
      zipCode: addr.zipCode || "",
      state: addr.state || "",
      city: addr.city || "",
      neighborhood: addr.neighborhood || "",
    });
    setError("");
    setSuccess("");
    setWarning("");
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setWarning("");
    setSaving(true);
    try {
      if (editingId) {
        const res = await apiRequest(`/api/addresses/${editingId}`, {
          method: "PATCH",
          token,
          body: form,
        });
        if (res.warning) setWarning(res.warning);
        setSuccess("Endereço atualizado com sucesso!");
      } else {
        await apiRequest("/api/addresses", {
          method: "POST",
          token,
          body: form,
        });
        setSuccess("Endereço cadastrado com sucesso!");
      }
      resetForm();
      await loadAddresses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/api/addresses/${id}`, { method: "DELETE", token });
      if (editingId === id) resetForm();
      setSuccess("Endereço removido.");
      await loadAddresses();
    } catch (err) {
      setError(err.message);
    }
  }

  const limitReached = !editingId && addresses.length >= maxAddresses;

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: "1.9rem" }}>Meus Endereços</h1>
        <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>
          Cadastre até {maxAddresses} endereços de entrega ({addresses.length}/{maxAddresses} cadastrados).
        </p>
      </div>

      {hasOrderInRoute && (
        <div className="alert alert-warning" style={{ marginBottom: 16 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Pedido em rota:</strong> você possui um pedido a caminho. Alterações nos endereços salvos não serão repassadas ao entregador do pedido em andamento.
          </div>
        </div>
      )}

      {warning && <div className="alert alert-warning" style={{ marginBottom: 16 }}>{warning}</div>}
      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}
      {success && <div className="alert alert-success" style={{ marginBottom: 16 }}>{success}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 24, alignItems: "start" }}>
        <section className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: "1.25rem", marginBottom: 14 }}>
            {editingId ? "Editar endereço" : "Novo endereço"}
          </h2>

          {limitReached && (
            <div className="alert alert-warning" style={{ marginBottom: 14 }}>
              Você atingiu o limite de {maxAddresses} endereços. Exclua um endereço existente para cadastrar outro.
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="field">
              <label htmlFor="addr-label">Identificação (opcional)</label>
              <input
                id="addr-label"
                className="input"
                placeholder="Ex.: Casa, Trabalho"
                value={form.label}
                onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                disabled={limitReached}
              />
            </div>

            <div className="field">
              <label htmlFor="addr-street">Logradouro</label>
              <input
                id="addr-street"
                className="input"
                placeholder="Rua, avenida, travessa..."
                value={form.street}
                onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))}
                required
                disabled={limitReached}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 12, alignItems: "end" }}>
              <div className="field">
                <label htmlFor="addr-number">Número</label>
                <input
                  id="addr-number"
                  className="input"
                  placeholder="Ex.: 120"
                  value={form.noNumber ? "" : form.number}
                  onChange={(e) => setForm((f) => ({ ...f, number: e.target.value }))}
                  disabled={limitReached || form.noNumber}
                  required={!form.noNumber}
                />
              </div>
              <label className="checkbox-row" style={{ paddingBottom: 10 }}>
                <input
                  type="checkbox"
                  checked={form.noNumber}
                  disabled={limitReached}
                  onChange={(e) => setForm((f) => ({ ...f, noNumber: e.target.checked }))}
                />
                <span>Sem número</span>
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div className="field">
                <label htmlFor="addr-complement">Complemento (opcional)</label>
                <input
                  id="addr-complement"
                  className="input"
                  placeholder="Apto, bloco..."
                  value={form.complement}
                  onChange={(e) => setForm((f) => ({ ...f, complement: e.target.value }))}
                  disabled={limitReached}
                />
              </div>
              <div className="field">
                <label htmlFor="addr-ref">Ponto de referência (opcional)</label>
                <input
                  id="addr-ref"
                  className="input"
                  placeholder="Próximo à padaria..."
                  value={form.reference}
                  onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))}
                  disabled={limitReached}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 90px", gap: 10 }}>
              <div className="field">
                <label htmlFor="addr-zip">CEP</label>
                <input
                  id="addr-zip"
                  className="input"
                  placeholder="00000-000"
                  value={form.zipCode}
                  onChange={(e) => setForm((f) => ({ ...f, zipCode: e.target.value }))}
                  required
                  disabled={limitReached}
                />
              </div>
              <div className="field">
                <label htmlFor="addr-state">Estado</label>
                <input
                  id="addr-state"
                  className="input"
                  maxLength={2}
                  placeholder="SP"
                  value={form.state}
                  onChange={(e) => setForm((f) => ({ ...f, state: e.target.value.toUpperCase() }))}
                  required
                  disabled={limitReached}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div className="field">
                <label htmlFor="addr-city">Cidade</label>
                <input
                  id="addr-city"
                  className="input"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  required
                  disabled={limitReached}
                />
              </div>
              <div className="field">
                <label htmlFor="addr-neighborhood">Bairro</label>
                <input
                  id="addr-neighborhood"
                  className="input"
                  value={form.neighborhood}
                  onChange={(e) => setForm((f) => ({ ...f, neighborhood: e.target.value }))}
                  required
                  disabled={limitReached}
                />
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
              <button type="submit" className="btn btn-primary" disabled={saving || limitReached}>
                <Plus size={16} />
                {saving ? "Salvando..." : editingId ? "Salvar alterações" : "Cadastrar endereço"}
              </button>
              {editingId && (
                <button type="button" className="btn btn-outline" onClick={resetForm}>
                  Cancelar edição
                </button>
              )}
            </div>
          </form>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ fontSize: "1.25rem" }}>Endereços salvos</h2>
          {loading ? (
            <div className="card" style={{ padding: 20 }}>Carregando endereços...</div>
          ) : addresses.length === 0 ? (
            <div className="card" style={{ padding: 24, color: "var(--text-muted)" }}>
              Nenhum endereço cadastrado ainda.
            </div>
          ) : (
            addresses.map((addr) => (
              <div key={addr.id} className="card" style={{ padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <MapPin size={18} color="var(--purple)" />
                    <strong>{addr.label || "Endereço de entrega"}</strong>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => startEdit(addr)}>
                      <Pencil size={14} /> Editar
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(addr.id)}>
                      <Trash2 size={14} /> Excluir
                    </button>
                  </div>
                </div>
                <p style={{ margin: "8px 0 2px", fontSize: "0.94rem" }}>
                  {addr.street}, {addr.noNumber ? "sem número" : addr.number}
                  {addr.complement ? ` — ${addr.complement}` : ""}
                </p>
                <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-muted)" }}>
                  {addr.neighborhood} • {addr.city}/{addr.state} • CEP {addr.zipCode}
                </p>
                {addr.reference && (
                  <p style={{ margin: "4px 0 0", fontSize: "0.84rem", color: "var(--espresso)" }}>
                    Referência: {addr.reference}
                  </p>
                )}
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
