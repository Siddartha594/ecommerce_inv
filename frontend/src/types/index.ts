export type Role = 'admin' | 'inventory_manager' | 'sales_manager' | 'support' | 'customer';

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
export type IssueStatus = 'open' | 'in_progress' | 'resolved';

export type ProductCategory = 'Electronics' | 'Clothing' | 'Books' | 'Home & Garden' | 'Sports' | 'Toys' | 'Beauty' | 'Automotive';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: ProductCategory;
  price: number;
  cost_price: number;
  description: string;
  image_url: string;
  is_active: boolean;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  product_id: string;
  quantity: number;
  reorder_level: number;
  warehouse_location: string;
  last_updated: string;
  product?: Product;
}

export interface OrderItem {
  id?: number;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export interface Order {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  items: OrderItem[];
  total_amount: number;
  status: string;
  shipping_address: string;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  total_orders: number;
  total_spent: number;
  joined_at: string;
  is_active: boolean;
}

export interface ReportData {
  total_revenue: number;
  total_orders: number;
  total_products: number;
  total_customers: number;
  revenue_growth: number | null;
  orders_growth: number | null;
  top_products: { name: string; sales: number; revenue: number }[];
  monthly_sales: { month: string; revenue: number; orders: number }[];
  orders_by_status: { status: OrderStatus; count: number }[];
  category_revenue: { category: string; revenue: number }[];
  low_stock_count: number;
  out_of_stock_count: number;
}

export interface SupportIssue {
  id: string;
  title: string;
  description: string;
  product_id?: string | null;
  product_name?: string | null;
  order_id?: string | null;
  image_url?: string | null;
  reported_by: string;
  reported_name: string;
  status: IssueStatus;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  id: number;
  product_id: string;
  quantity: number;
  added_at: string;
  updated_at: string;
  product: Product;
  line_total: number;
}

export interface CartSummary {
  items: CartItem[];
  total_items: number;
  total_amount: number;
}

export interface UserSession {
  id: number;
  session_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_role: Role;
  action: string;
  entity_type?: string | null;
  entity_id?: string | null;
  details?: string | null;
  is_active: boolean;
  created_at: string;
}
