'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem('cart') || '[]')); } catch (e) { setItems([]); }
    setReady(true);
  }, []);

  const persist = useCallback((next) => {
    setItems(next);
    localStorage.setItem('cart', JSON.stringify(next));
  }, []);

  const add = useCallback((product, qty = 1) => {
    const next = [...JSON.parse(localStorage.getItem('cart') || '[]')];
    const i = next.findIndex(x => x.id === product.id);
    if (i >= 0) next[i].qty += qty;
    else next.push({ id: product.id, title: product.title, price: Number(product.price), image_url: product.image_url, qty });
    persist(next);
  }, [persist]);

  const setQty = useCallback((id, qty) => {
    const next = JSON.parse(localStorage.getItem('cart') || '[]').map(x => x.id === id ? { ...x, qty: Math.max(1, qty) } : x);
    persist(next);
  }, [persist]);

  const remove = useCallback((id) => {
    persist(JSON.parse(localStorage.getItem('cart') || '[]').filter(x => x.id !== id));
  }, [persist]);

  const clear = useCallback(() => persist([]), [persist]);

  const count = items.reduce((s, x) => s + x.qty, 0);
  const total = items.reduce((s, x) => s + x.price * x.qty, 0);

  return (
    <CartContext.Provider value={{ items, ready, add, setQty, remove, clear, count, total }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
