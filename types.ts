// FIX: Defined User interface directly in types.ts to break a circular dependency with authService.ts.
// The previous import and re-export of User from authService.ts was causing compilation errors.
export interface User {
    id: string;
    email: string;
    role: 'admin' | 'customer';
    phoneNumber?: string;
    shopAddress?: string;
    tradeLicense?: string;
    trn?: string;
}

export interface OrderItem {
  sku: string;
  itemName: string;
  quantity: number;
  unit: string; // The unit of the order, e.g., 'carton'
  unitPrice: number; // Price for the unit WITH VAT (derived from sellingPrice)
  baseUnitPrice: number; // Price for the unit WITHOUT VAT (derived from sellingPrice)
  vatRate: number; // e.g., 0.05 or 0
  unitCostPrice: number; // NEW: The cost of the item at the time of sale
}

export interface SavedOrder {
  id: string;
  timestamp: string;
  items: OrderItem[];
  subTotal: number;
  totalVat: number;
  grandTotal: number;
  totalCost: number; // NEW: The total cost of goods sold for this order
  totalProfit: number; // NEW: The profit from this order (subTotal - totalCost)
  status: 'paid' | 'unpaid';
  customerEmail: string;
  customerDetails: User;
}

export type Page = 'dashboard' | 'inventory' | 'purchases' | 'my-orders' | 'customers' | 'point-of-sale' | 'customer-dashboard' | 'vendors';

export interface UnitConversionValue {
    factor: number;
    code: string;
}

export interface UnitDefinition {
    name: string;
    code: string;
}

export interface InventoryItem {
    sku: string;
    description: string;
    costPrice: number; // NEW: The cost of the product
    sellingPrice: number; // REPLACES `price`. This is the BASE PRICE, WITHOUT VAT.
    quantity: number; // Quantity in stockUnit
    stockUnit: string; // e.g., 'pcs'
    category?: string; // Optional: e.g., 'Beverages'
    subcategory?: string; // Optional: e.g., 'Coffee'
    conversions?: { [unitName: string]: UnitConversionValue }; // e.g., { "carton": { factor: 20, code: "CTN" } }
    imageUrl?: string; // Optional: URL or Base64 data URL of the product image
    barcode?: string; // Optional: UPC/EAN or other barcode
    vatApplicable?: boolean; // To track if VAT should be applied
}

export type Product = InventoryItem;

export type ImportMode = 'merge' | 'replace';

export interface PurchaseInvoiceItem {
  sku: string;
  itemName: string;
  quantity: number;
  purchaseUnit: string;
  costPrice: number; // Price PER purchaseUnit
  sellingPrice: number; // Price PER purchaseUnit
}

export interface Vendor {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface PurchaseInvoice {
  id: string;
  docNumber: string;
  date: string;
  supplier: Vendor;
  items: PurchaseInvoiceItem[];
  grandTotal: number;
}

// FIX: Add the missing `BillingAiResponse` type for billing assistant AI responses.
export interface BillingAiResponse {
    action: 'answer' | 'pay';
    responseText: string;
    orderIdToPay?: string;
}

export interface ChatMessage {
    role: 'user' | 'model';
    text: string;
}

export interface ChatAiResponse {
    action: 'answer' | 'add_items' | 'clarify_item' | 'error' | 'confirm_order';
    responseText: string;
    itemsToAdd?: Omit<OrderItem, 'baseUnitPrice' | 'vatRate' | 'unitCostPrice'>[]; // AI only returns final unitPrice (based on selling price)
}