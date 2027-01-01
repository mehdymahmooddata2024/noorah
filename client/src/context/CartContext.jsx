import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'noorah_cart';

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart);
  const [lastAdded, setLastAdded] = useState(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  function addItem(newItem) {
    setLastAdded({ name: newItem.product_name, ml: newItem.ml, at: Date.now() });
    setItems((prev) => {
      const existing = prev.find((i) => i.size_id === newItem.size_id);
      if (existing) {
        return prev.map((i) =>
          i.size_id === newItem.size_id ? { ...i, ...newItem, quantity: Math.min(50, i.quantity + newItem.quantity) } : i
        );
      }
      return [...prev, newItem];
    });
  }

  function updateQuantity(size_id, quantity) {
    setItems((prev) =>
      prev
        .map((i) => (i.size_id === size_id ? { ...i, quantity: Math.max(1, Math.min(50, quantity)) } : i))
    );
  }

  function removeItem(size_id) {
    setItems((prev) => prev.filter((i) => i.size_id !== size_id));
  }

  function clearCart() {
    setItems([]);
  }

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0),
    [items]
  );

  const totalCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);

  const value = { items, lastAdded, addItem, updateQuantity, removeItem, clearCart, subtotal, totalCount };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
