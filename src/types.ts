export type Role = 'admin' | 'finance' | 'clinic' | 'inventory';

export interface User {
  id: string;
  username: string;
  label: string;
  role: Role;
  allowedPages: string[];
}

export interface InventoryItem {
  id: string;
  name: string;
  cat: string;
  stock: number;
  min: number;
  price: number;
}

export interface InvoiceItem {
  invId: string; // references InventoryItem id
  name: string;
  qty: number;
  price: number;
}

export type InvoiceStatus = 'paid' | 'pending' | 'overdue' | 'cancelled';

export interface Invoice {
  id: string;
  custId: string;
  customer: string;
  addr?: string;
  date: string;
  due: string;
  status: InvoiceStatus;
  payMethod?: string;
  terms: string;
  po?: string;
  items: InvoiceItem[];
  notes?: string;
  invoiceType?: 'General Invoice' | 'Proforma Invoice';
  bankDetails?: string;
}

export type OrderStatus = 'pending' | 'completed' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'overdue' | 'partial';

export interface Order {
  id: string;
  custId: string;
  customer: string;
  addr?: string;
  date: string;
  status: OrderStatus;
  payStatus: PaymentStatus;
  payMethod?: string;
  items: InvoiceItem[]; // reuse same structure
  notes?: string;
  deliverySchedule?: string;
  courier?: string;
  invoiceIdRef?: string;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  city?: string;
  addr?: string;
  creditLimit?: number;
  creditTerms?: string;
  creditApproved?: boolean;
}

export interface Expense {
  id: string;
  date: string;
  cat: string;
  desc?: string;
  amount: number;
  paidby?: string;
}

export interface Receipt {
  id: string;
  custId: string;
  customer: string;
  addr?: string;
  date: string;
  method: string;
  invRef?: string; // references Invoice id
  notes?: string;
  bankDetails?: string;
  items: InvoiceItem[];
  total: number;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  username: string;
  role: string;
  action: string;
  details: string;
}

export type QuotationStatus = 'draft' | 'sent' | 'approved' | 'declined';

export interface Quotation {
  id: string;
  custId: string;
  customer: string;
  addr?: string;
  date: string;
  validUntil: string;
  status: QuotationStatus;
  items: InvoiceItem[];
  notes?: string;
  bankDetails?: string;
}

