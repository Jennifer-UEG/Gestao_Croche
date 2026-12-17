import {
  CreditCard,
  Headphones,
  LogOut,
  MapPin,
  Package,
  ShoppingBag,
  ShoppingCart,
  Store,
  User,
} from "lucide-react";

export function Header({
  user,
  activeTab,
  onSelectTab,
  onOpenProfile,
  onOpenCart,
  onOpenSac,
  onLogout,
  cartUnits = 0,
}) {
  const firstName = user?.name?.split(" ")[0] || "Visitante";
  const isSeller = user?.role === "seller";

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="header-left">
          <button
            type="button"
            className="profile-trigger"
            onClick={onOpenProfile}
            title="Ver dados do perfil"
          >
            <span className="avatar-circle">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} />
              ) : (
                <User size={18} />
              )}
            </span>
            <span className="greeting-text">Olá, {firstName}!</span>
          </button>
          <span className="role-pill">{isSeller ? "Vendedora" : "Cliente"}</span>
        </div>

        <div className="brand-center">
          <span className="brand-dot" />
          Fio &amp; Encanto
        </div>

        <nav className="header-nav">
          {isSeller ? (
            <>
              <button
                type="button"
                className={`nav-btn ${activeTab === "seller-products" ? "active" : ""}`}
                onClick={() => onSelectTab("seller-products")}
              >
                <Store size={16} /> Produtos
              </button>
              <button
                type="button"
                className={`nav-btn ${activeTab === "seller-payments" ? "active" : ""}`}
                onClick={() => onSelectTab("seller-payments")}
              >
                <CreditCard size={16} /> Pagamentos
              </button>
              <button
                type="button"
                className={`nav-btn ${activeTab === "seller-orders" ? "active" : ""}`}
                onClick={() => onSelectTab("seller-orders")}
              >
                <Package size={16} /> Pedidos
              </button>
              <button
                type="button"
                className={`nav-btn ${activeTab === "seller-sac" ? "active" : ""}`}
                onClick={() => onSelectTab("seller-sac")}
              >
                <Headphones size={16} /> SAC
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={`nav-btn ${activeTab === "catalog" ? "active" : ""}`}
                onClick={() => onSelectTab("catalog")}
              >
                <ShoppingBag size={16} /> Catálogo
              </button>
              <button
                type="button"
                className={`nav-btn ${activeTab === "orders" ? "active" : ""}`}
                onClick={() => onSelectTab("orders")}
              >
                <Package size={16} /> Meus pedidos
              </button>
              <button
                type="button"
                className={`nav-btn ${activeTab === "addresses" ? "active" : ""}`}
                onClick={() => onSelectTab("addresses")}
              >
                <MapPin size={16} /> Endereços
              </button>
              <button type="button" className="nav-btn" onClick={onOpenSac}>
                <Headphones size={16} /> SAC
              </button>
              <button
                type="button"
                className="cart-btn"
                onClick={onOpenCart}
                aria-label="Abrir carrinho"
              >
                <ShoppingCart size={18} />
                <span>Carrinho</span>
                <span className="cart-badge">{cartUnits}</span>
              </button>
            </>
          )}

          <button
            type="button"
            className="nav-btn"
            onClick={onLogout}
            title="Sair da conta"
          >
            <LogOut size={16} /> Sair
          </button>
        </nav>
      </div>
    </header>
  );
}
