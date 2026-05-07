import { useCallback, useEffect, useMemo, useState } from "react";
import { cartAPI } from "@/services/cart";

export function useCart({ user, notify }) {
  const [localCart, setLocalCart] = useState([]);
  const [serverCart, setServerCart] = useState(null);

  const refreshServerCart = useCallback(async () => {
    if (!user) return;
    try {
      const summary = await cartAPI.getCart();
      setServerCart(summary);
    } catch (err) {
      console.error("Error cargando carrito:", err.message);
    }
  }, [user]);

  useEffect(() => {
    if (user) refreshServerCart();
    else setServerCart(null);
  }, [user, refreshServerCart]);

  const addToCart = useCallback(
    async (item) => {
      if (user) {
        try {
          await cartAPI.addItem(item.id, 1);
          await refreshServerCart();
          notify?.((item.woodName || item.name) + " agregado al carrito");
        } catch (err) {
          notify?.(err.message, "error");
        }
        return;
      }
      setLocalCart((prev) => {
        const existing = prev.find((c) => c.id === item.id);
        if (existing) {
          return prev.map((c) =>
            c.id === item.id ? { ...c, qty: c.qty + 1 } : c,
          );
        }
        return [...prev, { ...item, qty: 1 }];
      });
      notify?.((item.woodName || item.name) + " agregado al carrito");
    },
    [user, refreshServerCart, notify],
  );

  const removeFromCart = useCallback(
    async (id) => {
      if (user && serverCart) {
        try {
          await cartAPI.removeItem(id);
          await refreshServerCart();
        } catch (err) {
          notify?.(err.message, "error");
        }
        return;
      }
      setLocalCart((prev) => prev.filter((c) => c.id !== id));
    },
    [user, serverCart, refreshServerCart, notify],
  );

  const updateCartQty = useCallback(
    async (id, qty) => {
      if (qty <= 0) {
        removeFromCart(id);
        return;
      }
      if (user && serverCart) {
        try {
          await cartAPI.updateItem(id, qty);
          await refreshServerCart();
        } catch (err) {
          notify?.(err.message, "error");
        }
        return;
      }
      setLocalCart((prev) =>
        prev.map((c) => (c.id === id ? { ...c, qty } : c)),
      );
    },
    [user, serverCart, removeFromCart, refreshServerCart, notify],
  );

  const cart = useMemo(() => {
    if (user && serverCart) {
      return serverCart.items.map((item) => ({
        id: item.id,
        pieceId: item.piece_id,
        woodName: item.piece?.wood_type?.name || "Madera",
        emoji: "🪵",
        largo: item.piece?.largo_m,
        ancho: item.piece?.ancho_m,
        alto: item.piece?.alto_m,
        price: Number(item.piece?.unit_price || 0),
        qty: item.quantity,
        quantity: item.piece?.quantity,
      }));
    }
    return localCart;
  }, [user, serverCart, localCart]);

  return { cart, serverCart, addToCart, removeFromCart, updateCartQty };
}
