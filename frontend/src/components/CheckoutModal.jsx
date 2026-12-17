import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, CreditCard, MapPin, QrCode, Upload, X } from "lucide-react";
import { apiRequest, uploadFile } from "../api.js";
import { formatCents } from "../utils/format.js";

function FakePixQr({ amountCents, pixKey }) {
  // Deterministic visual QR matrix for academic simulation
  const cells = [];
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const inFinder =
        (r < 4 && c < 4) ||
        (r < 4 && c > 10) ||
        (r > 10 && c < 4);
      const active = inFinder
        ? r === 0 || r === 3 || r === 11 || r === 14 || c === 0 || c === 3 || c === 11 || c === 14 || (r % 2 === 1 && c % 2 === 1)
        : ((r * 7 + c * 13 + (amountCents % 17)) % 3 === 0);
      if (active) {
        cells.push(<rect key={`${r}-${c}`} x={c * 10 + 10} y={r * 10 + 10} width="8" height="8" rx="1.5" fill="#2D1854" />);
      }
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: 16, background: "#FFFFFF", borderRadius: 14, border: "1px solid var(--border)" }}>
      <svg viewBox="0 0 170 170" width="160" height="160" role="img" aria-label="QR Code Pix fictício">
        <rect width="170" height="170" rx="10" fill="#FFFFFF" />
        {cells}
      </svg>
      <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--forest)" }}>
        Valor a pagar: {formatCents(amountCents)}
      </div>
      <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", textAlign: "center" }}>
        Chave Pix (simulação acadêmica): <strong>{pixKey}</strong>
      </div>
    </div>
  );
}

export function CheckoutModal({
  token,
  store,
  selectedItems,
  totalCents,
  onClose,
  onSuccess,
  onGoToAddresses,
}) {
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("pix");

  // Card simulated fields (never sent/stored in full)
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [installments, setInstallments] = useState(1);

  // Pix receipt upload
  const [pixReceiptUrl, setPixReceiptUrl] = useState("");
  const [pixFileName, setPixFileName] = useState("");
  const [uploading, setUploading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/api/addresses", { token })
      .then((data) => {
        const list = data.addresses || [];
        setAddresses(list);
        if (list.length > 0) setSelectedAddressId(list[0].id);
      })
      .catch(() => {});
  }, [token]);

  async function handleReceiptUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const uploaded = await uploadFile(file, "receipt", token);
      setPixReceiptUrl(uploaded.url);
      setPixFileName(file.name);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleConfirm(event) {
    event.preventDefault();
    setError("");

    if (!selectedAddressId) {
      setError("Cadastre ou selecione um endereço de entrega antes de finalizar.");
      return;
    }

    const selectedProductIds = selectedItems.map((item) => item.productId);

    if (paymentMethod === "card") {
      const digits = cardNumber.replace(/\D/g, "");
      if (digits.length < 4) {
        setError("Informe um número de cartão fictício com pelo menos 4 dígitos.");
        return;
      }
      if (!cardExpiry.trim() || cardCvv.trim().length < 3) {
        setError("Informe a validade e o código de segurança fictício para simular o pagamento.");
        return;
      }

      setSubmitting(true);
      try {
        // Note: cardNumber and cardCvv are NEVER sent to or stored by the server.
        const order = await onSuccess({
          addressId: selectedAddressId,
          paymentMethod: "card",
          installments: Number(installments),
          cardLast4: digits.slice(-4),
          selectedProductIds,
        });
        return order;
      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
    } else {
      if (!pixReceiptUrl) {
        setError("Anexe o comprovante do Pix para enviar o pedido para aprovação.");
        return;
      }
      setSubmitting(true);
      try {
        const order = await onSuccess({
          addressId: selectedAddressId,
          paymentMethod: "pix",
          pixReceiptUrl,
          selectedProductIds,
        });
        return order;
      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ fontSize: "1.4rem" }}>Finalizar Compra</h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="alert alert-warning" style={{ marginBottom: 16 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Simulação acadêmica:</strong> nenhuma transação financeira real será realizada.
          </div>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: 14 }}>{error}</div>}

        <form onSubmit={handleConfirm} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <section className="card" style={{ padding: 14, background: "var(--bg-warm)" }}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Resumo dos itens selecionados</div>
            {selectedItems.map((item) => (
              <div key={item.productId} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", padding: "3px 0" }}>
                <span>{item.quantity}× {item.name}</span>
                <strong>{formatCents(item.subtotalCents)}</strong>
              </div>
            ))}
            <div style={{ borderTop: "1px solid var(--border)", marginTop: 8, paddingTop: 8, display: "flex", justifyContent: "space-between", fontSize: "1.08rem" }}>
              <strong>Total</strong>
              <strong style={{ color: "var(--forest)" }}>{formatCents(totalCents)}</strong>
            </div>
          </section>

          <section>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <label style={{ fontWeight: 700, color: "var(--espresso)", display: "flex", alignItems: "center", gap: 6 }}>
                <MapPin size={16} /> Endereço de entrega
              </label>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  onClose();
                  onGoToAddresses();
                }}
              >
                Gerenciar endereços
              </button>
            </div>

            {addresses.length === 0 ? (
              <div className="alert alert-warning">
                Você ainda não possui endereços cadastrados. Cadastre um endereço para concluir a compra.
              </div>
            ) : (
              <select
                className="select"
                value={selectedAddressId}
                onChange={(e) => setSelectedAddressId(e.target.value)}
              >
                {addresses.map((addr) => (
                  <option key={addr.id} value={addr.id}>
                    {addr.label ? `${addr.label} — ` : ""}
                    {addr.street}, {addr.noNumber ? "sem número" : addr.number} ({addr.neighborhood}, {addr.city}/{addr.state})
                  </option>
                ))}
              </select>
            )}
          </section>

          <section>
            <div style={{ fontWeight: 700, color: "var(--espresso)", marginBottom: 10 }}>
              Forma de pagamento
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
              <button
                type="button"
                className={`btn ${paymentMethod === "pix" ? "btn-primary" : "btn-outline"}`}
                onClick={() => setPaymentMethod("pix")}
              >
                <QrCode size={18} /> Pix
              </button>
              <button
                type="button"
                className={`btn ${paymentMethod === "card" ? "btn-primary" : "btn-outline"}`}
                onClick={() => setPaymentMethod("card")}
              >
                <CreditCard size={18} /> Cartão de crédito
              </button>
            </div>

            {paymentMethod === "pix" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <FakePixQr amountCents={totalCents} pixKey={store.pixKey} />
                <div className="alert alert-warning">
                  <div>
                    <strong>Importante:</strong> o comprovante deve ser anexado abaixo para análise e aprovação do pedido pela vendedora.
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="pix-receipt">Anexar comprovante Pix (JPG, PNG, WebP ou PDF até 5 MB)</label>
                  <label className="btn btn-outline" style={{ cursor: "pointer", justifyContent: "flex-start" }}>
                    <Upload size={16} />
                    {uploading ? "Enviando comprovante..." : pixFileName || "Selecionar arquivo do comprovante"}
                    <input
                      id="pix-receipt"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      style={{ display: "none" }}
                      onChange={handleReceiptUpload}
                    />
                  </label>
                  {pixReceiptUrl && (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--forest)", fontSize: "0.86rem", fontWeight: 600 }}>
                      <CheckCircle2 size={16} /> Comprovante anexado com sucesso!
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--text-muted)" }}>
                  Use dados fictícios. Para sua segurança, o código de segurança e o número completo do cartão não são armazenados.
                </p>
                <div className="field">
                  <label htmlFor="card-number">Número do cartão (fictício)</label>
                  <input
                    id="card-number"
                    className="input"
                    type="text"
                    placeholder="0000 0000 0000 4242"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    required
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                  <div className="field">
                    <label htmlFor="card-expiry">Validade</label>
                    <input
                      id="card-expiry"
                      className="input"
                      type="text"
                      placeholder="12/29"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="card-cvv">CVV</label>
                    <input
                      id="card-cvv"
                      className="input"
                      type="password"
                      maxLength={4}
                      placeholder="123"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="card-installments">Parcelas (sem juros)</label>
                    <select
                      id="card-installments"
                      className="select"
                      value={installments}
                      onChange={(e) => setInstallments(Number(e.target.value))}
                    >
                      <option value={1}>1× de {formatCents(totalCents)}</option>
                      <option value={2}>2× de {formatCents(Math.round(totalCents / 2))}</option>
                      <option value={3}>3× de {formatCents(Math.round(totalCents / 3))}</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </section>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || uploading || addresses.length === 0}
            >
              {submitting ? "Finalizando..." : "Confirmar pedido"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
