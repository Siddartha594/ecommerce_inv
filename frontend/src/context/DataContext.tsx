import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { api } from '../api/client';
import { Product, InventoryItem, Order, Customer, CartSummary, UserSession } from '../types';

interface ProductPayload {
  name: string; sku: string; category: string;
  price: number; cost_price: number; description: string;
  image_url: string; is_active: boolean;
}

interface CustomerPayload {
  name: string; email: string; phone: string; address: string; is_active: boolean;
}

interface CheckoutPayload {
  shipping_address: string;
}

interface DataContextValue {
  products:  Product[];
  inventory: InventoryItem[];
  orders:    Order[];
  customers: Customer[];
  cart: CartSummary;
  sessions: UserSession[];
  loading:   boolean;
  error:     string | null;
  fetchProducts:     () => Promise<void>;
  addProduct:        (payload: ProductPayload) => Promise<Product>;
  updateProduct:     (id: string, payload: ProductPayload) => Promise<Product>;
  deleteProduct:     (id: string) => Promise<void>;
  fetchInventory:    () => Promise<void>;
  updateInventory:   (id: string, quantity: number) => Promise<InventoryItem>;
  fetchOrders:       () => Promise<void>;
  updateOrderStatus: (id: string, status: string) => Promise<Order>;
  fetchCustomers:    () => Promise<void>;
  updateCustomer:    (id: string, payload: CustomerPayload) => Promise<Customer>;
  fetchCart:         () => Promise<void>;
  addCartItem:       (productId: string, quantity?: number) => Promise<CartSummary>;
  updateCartItem:    (cartItemId: number, quantity: number) => Promise<CartSummary>;
  removeCartItem:    (cartItemId: number) => Promise<CartSummary>;
  checkoutCart:      (payload: CheckoutPayload) => Promise<Order>;
  fetchSessions:     () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

function toError(e: unknown): Error {
  return e instanceof Error ? e : new Error(String(e));
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [products,  setProducts]  = useState<Product[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [orders,    setOrders]    = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cart, setCart] = useState<CartSummary>({ items: [], total_items: 0, total_amount: 0 });
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [loading,   setLoading]   = useState<boolean>(false);
  const [error,     setError]     = useState<string | null>(null);

  function startLoad() { setLoading(true); }
  function stopLoad()  { setLoading(false); }
  function handleErr(e: unknown) { setError(toError(e).message || 'Something went wrong'); setLoading(false); }

  const fetchProducts = useCallback(async (): Promise<void> => {
    setError(null); startLoad();
    try { const data: Product[] = await api.get('/products'); setProducts(data); stopLoad(); }
    catch (e) { handleErr(e); }
  }, []);

  const addProduct = useCallback(async (payload: ProductPayload): Promise<Product> => {
    try { const data: Product = await api.post('/products', payload); setProducts(prev => [...prev, data]); return data; }
    catch (e) { handleErr(e); throw toError(e); }
  }, []);

  const updateProduct = useCallback(async (id: string, payload: ProductPayload): Promise<Product> => {
    try { const data: Product = await api.put('/products/' + id, payload); setProducts(prev => prev.map(p => p.id === id ? data : p)); return data; }
    catch (e) { handleErr(e); throw toError(e); }
  }, []);

  const deleteProduct = useCallback(async (id: string): Promise<void> => {
    try { await api.delete('/products/' + id); setProducts(prev => prev.filter(p => p.id !== id)); }
    catch (e) { handleErr(e); throw toError(e); }
  }, []);

  const fetchInventory = useCallback(async (): Promise<void> => {
    setError(null); startLoad();
    try { const data: InventoryItem[] = await api.get('/inventory'); setInventory(data); stopLoad(); }
    catch (e) { handleErr(e); }
  }, []);

  const updateInventory = useCallback(async (id: string, quantity: number): Promise<InventoryItem> => {
    try { const data: InventoryItem = await api.put('/inventory/' + id, { quantity }); setInventory(prev => prev.map(i => i.id === id ? data : i)); return data; }
    catch (e) { handleErr(e); throw toError(e); }
  }, []);

  const fetchOrders = useCallback(async (): Promise<void> => {
    setError(null); startLoad();
    try { const data: Order[] = await api.get('/orders'); setOrders(data); stopLoad(); }
    catch (e) { handleErr(e); }
  }, []);

  const updateOrderStatus = useCallback(async (id: string, status: string): Promise<Order> => {
    try { const data: Order = await api.patch('/orders/' + id + '/status', { status }); setOrders(prev => prev.map(o => o.id === id ? data : o)); return data; }
    catch (e) { handleErr(e); throw toError(e); }
  }, []);

  const fetchCustomers = useCallback(async (): Promise<void> => {
    setError(null); startLoad();
    try { const data: Customer[] = await api.get('/customers'); setCustomers(data); stopLoad(); }
    catch (e) { handleErr(e); }
  }, []);

  const updateCustomer = useCallback(async (id: string, payload: CustomerPayload): Promise<Customer> => {
    try { const data: Customer = await api.put('/customers/' + id, payload); setCustomers(prev => prev.map(c => c.id === id ? data : c)); return data; }
    catch (e) { handleErr(e); throw toError(e); }
  }, []);

  const fetchCart = useCallback(async (): Promise<void> => {
    setError(null); startLoad();
    try { const data: CartSummary = await api.get('/cart'); setCart(data); stopLoad(); }
    catch (e) { handleErr(e); }
  }, []);

  const addCartItem = useCallback(async (productId: string, quantity = 1): Promise<CartSummary> => {
    try { const data: CartSummary = await api.post('/cart', { product_id: productId, quantity }); setCart(data); return data; }
    catch (e) { handleErr(e); throw toError(e); }
  }, []);

  const updateCartItem = useCallback(async (cartItemId: number, quantity: number): Promise<CartSummary> => {
    try { const data: CartSummary = await api.patch('/cart/' + cartItemId, { quantity }); setCart(data); return data; }
    catch (e) { handleErr(e); throw toError(e); }
  }, []);

  const removeCartItem = useCallback(async (cartItemId: number): Promise<CartSummary> => {
    try { const data: CartSummary = await api.delete('/cart/' + cartItemId); setCart(data); return data; }
    catch (e) { handleErr(e); throw toError(e); }
  }, []);

  const checkoutCart = useCallback(async (payload: CheckoutPayload): Promise<Order> => {
    try {
      const data: Order = await api.post('/cart/checkout', payload);
      setCart({ items: [], total_items: 0, total_amount: 0 });
      setOrders(prev => [data, ...prev]);
      return data;
    }
    catch (e) { handleErr(e); throw toError(e); }
  }, []);

  const fetchSessions = useCallback(async (): Promise<void> => {
    setError(null); startLoad();
    try { const data: UserSession[] = await api.get('/sessions'); setSessions(data); stopLoad(); }
    catch (e) { handleErr(e); }
  }, []);

  return (
    <DataContext.Provider value={{
      products, inventory, orders, customers, cart, sessions, loading, error,
      fetchProducts, addProduct, updateProduct, deleteProduct,
      fetchInventory, updateInventory,
      fetchOrders, updateOrderStatus,
      fetchCustomers, updateCustomer,
      fetchCart, addCartItem, updateCartItem, removeCartItem, checkoutCart,
      fetchSessions,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
