import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../api.js";

export function useCart(token, userRole) {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!token || userRole !== "customer") {
      setCart(null);
      return null;
    }
    setLoading(true);
    try {
      const data = await apiRequest("/api/carts/me", { token });
      setCart(data);
      return data;
    } finally {
      setLoading(false);
    }
  }, [token, userRole]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = useCallback(
    async (productId, quantity = 1) => {
      const activeCart = cart ?? (await refreshCart());
      const updated = await apiRequest(`/api/carts/${activeCart.id}/items`, {
        method: "POST",
        token,
        body: { productId, quantity },
      });
      setCart(updated);
      return updated;
    },
    [cart, token, refreshCart],
  );

  const updateItem = useCallback(
    async (productId, changes) => {
      if (!cart) return null;
      const updated = await apiRequest(`/api/carts/${cart.id}/items/${productId}`, {
        method: "PATCH",
        token,
        body: changes,
      });
      setCart(updated);
      return updated;
    },
    [cart, token],
  );

  const selectAllItems = useCallback(async () => {
    if (!cart || cart.items.length === 0) return cart;
    const updated = await apiRequest(`/api/carts/${cart.id}/select-all`, {
      method: "POST",
      token,
    });
    setCart(updated);
    return updated;
  }, [cart, token]);

  const removeItem = useCallback(
    async (productId) => {
      if (!cart) return null;
      const updated = await apiRequest(`/api/carts/${cart.id}/items/${productId}`, {
        method: "DELETE",
        token,
      });
      setCart(updated);
      return updated;
    },
    [cart, token],
  );

  const checkout = useCallback(
    async (payload) => {
      if (!cart) throw new Error("Carrinho não encontrado.");
      const order = await apiRequest(`/api/carts/${cart.id}/checkout`, {
        method: "POST",
        token,
        body: payload,
      });
      await refreshCart();
      return order;
    },
    [cart, token, refreshCart],
  );

  return {
    cart,
    loading,
    refreshCart,
    addItem,
    updateItem,
    selectAllItems,
    removeItem,
    checkout,
  };
}
