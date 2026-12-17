import { useCallback, useEffect, useState } from "react";
import { AddressesView } from "./components/AddressesView.jsx";
import { AuthScreen } from "./components/AuthScreen.jsx";
import { CartDrawer } from "./components/CartDrawer.jsx";
import { CatalogView } from "./components/CatalogView.jsx";
import { CheckoutModal } from "./components/CheckoutModal.jsx";
import { Footer } from "./components/Footer.jsx";
import { Header } from "./components/Header.jsx";
import { MyOrdersView } from "./components/MyOrdersView.jsx";
import { ProfileModal } from "./components/ProfileModal.jsx";
import { SacModal } from "./components/SacModal.jsx";
import { SellerOrdersView } from "./components/SellerOrdersView.jsx";
import { SellerPaymentsView } from "./components/SellerPaymentsView.jsx";
import { SellerProductsView } from "./components/SellerProductsView.jsx";
import { SellerSacView } from "./components/SellerSacView.jsx";
import { useAuth } from "./hooks/useAuth.js";
import { useCart } from "./hooks/useCart.js";
import { useStoreInfo } from "./hooks/useStoreInfo.js";

export function App() {
  const { token, user, loading, login, register, updateProfile, logout } = useAuth();
  const { store, categories } = useStoreInfo();
  const { cart, addItem, updateItem, selectAllItems, removeItem, checkout } = useCart(token, user?.role);

  const [activeTab, setActiveTab] = useState("catalog");
  const [profileOpen, setProfileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [sacOpen, setSacOpen] = useState(false);
  const [checkoutData, setCheckoutData] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!user) return;
    setActiveTab(user.role === "seller" ? "seller-products" : "catalog");
  }, [user?.id, user?.role]);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3500);
  }, []);

  async function handleAddToCart(product) {
    try {
      await addItem(product.id, 1);
      showToast(`"${product.name}" adicionado ao carrinho!`);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function handleCheckoutSubmit(payload) {
    const order = await checkout(payload);
    setCheckoutData(null);
    setCartOpen(false);
    setActiveTab("orders");
    showToast(
      order.paymentMethod === "pix"
        ? "Pedido enviado! Comprovante Pix aguardando aprovação da vendedora."
        : "Pedido aprovado com sucesso! Acompanhe em Meus pedidos.",
    );
    return order;
  }

  if (loading) {
    return (
      <div className="auth-wrapper">
        <div className="card" style={{ padding: 28 }}>Carregando loja...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onLogin={login} onRegister={register} />;
  }

  const isSeller = user.role === "seller";

  return (
    <div className="app-shell">
      <Header
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenSac={() => setSacOpen(true)}
        onLogout={logout}
        cartUnits={cart?.totalUnits || 0}
      />

      <main className="main-container">
        {toast && (
          <div
            className={`alert ${toast.type === "error" ? "alert-error" : "alert-success"}`}
            style={{ marginBottom: 18 }}
          >
            {toast.message}
          </div>
        )}

        {isSeller ? (
          <>
            {activeTab === "seller-products" && (
              <SellerProductsView token={token} categories={categories} />
            )}
            {activeTab === "seller-payments" && <SellerPaymentsView token={token} />}
            {activeTab === "seller-orders" && <SellerOrdersView token={token} />}
            {activeTab === "seller-sac" && <SellerSacView token={token} />}
          </>
        ) : (
          <>
            {activeTab === "catalog" && (
              <CatalogView categories={categories} onAddToCart={handleAddToCart} />
            )}
            {activeTab === "orders" && <MyOrdersView token={token} />}
            {activeTab === "addresses" && <AddressesView token={token} />}
          </>
        )}
      </main>

      <Footer store={store} isCustomer={!isSeller} onOpenSac={() => setSacOpen(true)} />

      {profileOpen && (
        <ProfileModal
          user={user}
          token={token}
          onClose={() => setProfileOpen(false)}
          onUpdateProfile={updateProfile}
          onGoToAddresses={() => setActiveTab("addresses")}
        />
      )}

      {!isSeller && cartOpen && (
        <CartDrawer
          cart={cart}
          onClose={() => setCartOpen(false)}
          onSelectAll={selectAllItems}
          onUpdateItem={updateItem}
          onRemoveItem={removeItem}
          onProceedToCheckout={(selectedItems, selectedTotalCents) => {
            setCartOpen(false);
            setCheckoutData({ selectedItems, totalCents: selectedTotalCents });
          }}
        />
      )}

      {!isSeller && checkoutData && (
        <CheckoutModal
          token={token}
          store={store}
          selectedItems={checkoutData.selectedItems}
          totalCents={checkoutData.totalCents}
          onClose={() => setCheckoutData(null)}
          onSuccess={handleCheckoutSubmit}
          onGoToAddresses={() => setActiveTab("addresses")}
        />
      )}

      {!isSeller && sacOpen && (
        <SacModal token={token} store={store} onClose={() => setSacOpen(false)} />
      )}
    </div>
  );
}
export default App;
