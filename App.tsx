import React, { useState, useEffect, useCallback } from 'react';
import { User, Page, InventoryItem, SavedOrder, OrderItem, PurchaseInvoice, PurchaseInvoiceItem, Vendor, UnitDefinition } from './types';
import { getCurrentUser, logout } from './services/authService';
import Login from './components/Login';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import PointOfSalePage from './components/pages/PointOfSale';
import DashboardPage from './components/pages/Dashboard';
import CustomerDashboardPage from './components/pages/CustomerDashboard';
import InventoryPage from './components/pages/Inventory';
import PurchasesPage from './components/pages/Purchases';
import CustomersPage from './components/pages/Customers';
import MyOrdersPage from './components/pages/MyOrdersPage';
import VendorsPage from './components/pages/Vendors';

// In a real app, this would be in separate files.
// For this exercise, mock data is defined here.
const MOCK_INVENTORY_DATA: InventoryItem[] = [
    { sku: 'COF-DRK-BNS-1', description: 'Dark Roast Coffee Beans - 1lb bag', costPrice: 10.00, sellingPrice: 15.00, quantity: 50, stockUnit: 'bag', category: 'Beverages', subcategory: 'Coffee', conversions: {}, imageUrl: 'https://images.unsplash.com/photo-1511920183353-3c0a1d5a5f36?ixlib=rb-4.0.3&q=85&fm=jpg&crop=entropy&cs=srgb&w=600', barcode: '725272730706', vatApplicable: true },
    { sku: 'TEA-GRN-100', description: 'Organic Green Tea - 100 bags', costPrice: 8.00, sellingPrice: 12.00, quantity: 8, stockUnit: 'box', category: 'Beverages', subcategory: 'Tea', conversions: {}, imageUrl: 'https://images.unsplash.com/photo-1627435601361-ec25f2b74421?ixlib=rb-4.0.3&q=85&fm=jpg&crop=entropy&cs=srgb&w=600', barcode: '8901039220115', vatApplicable: true },
    { sku: 'MUF-BLU-01', description: 'Blueberry Muffin', costPrice: 1.50, sellingPrice: 2.50, quantity: 120, stockUnit: 'pcs', category: 'Bakery', subcategory: 'Muffins', conversions: { "box": { factor: 6, code: 'BOX' }, "tray": { factor: 12, code: 'TRAY' } }, imageUrl: 'https://images.unsplash.com/photo-1587815073078-f636169821e3?ixlib=rb-4.0.3&q=85&fm=jpg&crop=entropy&cs=srgb&w=600', barcode: '030100123457', vatApplicable: true },
    { sku: 'CRO-PLN-01', description: 'Plain Croissant', costPrice: 1.20, sellingPrice: 2.00, quantity: 80, stockUnit: 'pcs', category: 'Bakery', subcategory: 'Pastries', conversions: { "box": { factor: 4, code: 'BOX4' } }, imageUrl: 'https://images.unsplash.com/photo-1549932252-3a58444a7378?ixlib=rb-4.0.3&q=85&fm=jpg&crop=entropy&cs=srgb&w=600', barcode: '078742010414', vatApplicable: true },
    { sku: 'SAN-TUR-WH', description: 'Turkey Sandwich on Wheat', costPrice: 5.00, sellingPrice: 8.50, quantity: 25, stockUnit: 'pcs', category: 'Lunch', subcategory: 'Sandwiches', conversions: {}, imageUrl: 'https://images.unsplash.com/photo-1553909489-cd47e0907910?ixlib=rb-4.0.3&q=85&fm=jpg&crop=entropy&cs=srgb&w=600', barcode: '041220861019', vatApplicable: false },
];

const MOCK_CUSTOMER_USER: User = { id: 'CUST-CUST1', email: 'customer@example.com', role: 'customer', phoneNumber: '555-0101', shopAddress: '456 Customer Dr, Unit B, Market City, 67890', tradeLicense: 'CUST-TL-12345', trn: '100-200-400' };
const MOCK_ADMIN_USER: User = { id: 'CUST-ADMN1', email: 'admin@example.com', role: 'admin', phoneNumber: '555-0100', shopAddress: '123 Admin Ave, Suite 100, Biz Town, 12345', tradeLicense: 'ADMIN-TL-98765', trn: '100-200-300' };

const MOCK_ORDERS_DATA: SavedOrder[] = [
    { id: 'ORD-583921', customerEmail: 'customer@example.com', customerDetails: MOCK_CUSTOMER_USER, timestamp: new Date(Date.now() - 86400000 * 2).toLocaleString(), items: [{ sku: 'MUF-BLU-01', itemName: 'Blueberry Muffin', quantity: 2, unit: 'pcs', unitPrice: 2.625, baseUnitPrice: 2.50, unitCostPrice: 1.50, vatRate: 0.05 }], subTotal: 5.00, totalVat: 0.25, totalCost: 3.00, totalProfit: 2.00, grandTotal: 5.25, status: 'paid' },
    { id: 'ORD-987123', customerEmail: 'admin@example.com', customerDetails: MOCK_ADMIN_USER, timestamp: new Date(Date.now() - 86400000).toLocaleString(), items: [{ sku: 'COF-DRK-BNS-1', itemName: 'Dark Roast Coffee Beans - 1lb bag', quantity: 1, unit: 'bag', unitPrice: 15.75, baseUnitPrice: 15.00, unitCostPrice: 10.00, vatRate: 0.05 }, { sku: 'CRO-PLN-01', itemName: 'Plain Croissant', quantity: 4, unit: 'pcs', unitPrice: 2.10, baseUnitPrice: 2.00, unitCostPrice: 1.20, vatRate: 0.05 }], subTotal: 23.00, totalVat: 1.15, totalCost: 14.80, totalProfit: 8.20, grandTotal: 24.15, status: 'unpaid' },
    { id: 'ORD-112233', customerEmail: 'customer@example.com', customerDetails: MOCK_CUSTOMER_USER, timestamp: new Date(Date.now() - 86400000 * 3).toLocaleString(), items: [{ sku: 'SAN-TUR-WH', itemName: 'Turkey Sandwich on Wheat', quantity: 2, unit: 'pcs', unitPrice: 8.50, baseUnitPrice: 8.50, unitCostPrice: 5.00, vatRate: 0 }], subTotal: 17.00, totalVat: 0.00, totalCost: 10.00, totalProfit: 7.00, grandTotal: 17.00, status: 'unpaid' },
];
const MOCK_VENDORS_DATA: Vendor[] = [
    { id: 'VEND-001', name: 'Bakery Supplies Inc.', email: 'sales@bakerysupplies.com', phone: '555-0201', address: '789 Wholesale Rd, Industrial Park, 12345' },
    { id: 'VEND-002', name: 'Coffee Roasters Co.', email: 'orders@coffeeroasters.com', phone: '555-0202', address: '321 Bean Blvd, Aroma Town, 67890' },
];

const MOCK_INVOICES_DATA: PurchaseInvoice[] = [
    { id: 'INV-001', docNumber: 'PO-1001', date: '2023-10-15', supplier: MOCK_VENDORS_DATA[0], items: [{ sku: 'MUF-BLU-01', itemName: 'Blueberry Muffin', quantity: 50, purchaseUnit: 'pcs', costPrice: 1.50, sellingPrice: 2.50 }], grandTotal: 75.00 },
];

const MOCK_UNITS: UnitDefinition[] = [
    { name: 'Dozen', code: 'DZ' },
    { name: 'Box', code: 'BOX' },
    { name: 'Packet', code: 'PKT' },
    { name: 'Bag', code: 'BAG' },
    { name: 'Case', code: 'CS' },
    { name: 'Tray', code: 'TRAY' },
    { name: 'Each', code: 'EA' },
    { name: 'pcs', code: 'PCS' }
];

const App: React.FC = () => {
    const [user, setUser] = useState<User | null>(getCurrentUser());
    const [page, setPage] = useState<Page>('dashboard');

    const [inventory, setInventory] = useState<InventoryItem[]>(() => {
      const saved = localStorage.getItem('inventory');
      return saved ? JSON.parse(saved) : MOCK_INVENTORY_DATA;
    });
    const [savedOrders, setSavedOrders] = useState<SavedOrder[]>(() => {
      const saved = localStorage.getItem('savedOrders');
      return saved ? JSON.parse(saved) : MOCK_ORDERS_DATA;
    });
    const [purchaseInvoices, setPurchaseInvoices] = useState<PurchaseInvoice[]>(() => {
      const saved = localStorage.getItem('purchaseInvoices');
      return saved ? JSON.parse(saved) : MOCK_INVOICES_DATA;
    });
    const [unitDefinitions, setUnitDefinitions] = useState<UnitDefinition[]>(() => {
        const saved = localStorage.getItem('unitDefinitions');
        return saved ? JSON.parse(saved) : MOCK_UNITS;
    });
    const [vendors, setVendors] = useState<Vendor[]>(() => {
        const saved = localStorage.getItem('vendors');
        return saved ? JSON.parse(saved) : MOCK_VENDORS_DATA;
    });
    const [currentOrderItems, setCurrentOrderItems] = useState<OrderItem[]>(() => {
        const saved = localStorage.getItem('currentOrder');
        return saved ? JSON.parse(saved) : [];
    });
    
    // This is now persisted to show notifications to admins across sessions.
    const [incomingOrders, setIncomingOrders] = useState<SavedOrder[]>(() => {
      const saved = localStorage.getItem('incomingOrders');
      return saved ? JSON.parse(saved) : [];
    });

    useEffect(() => {
        if (user) {
            setPage(user.role === 'admin' ? 'dashboard' : 'customer-dashboard');
        }
    }, [user]);

    useEffect(() => { localStorage.setItem('inventory', JSON.stringify(inventory)); }, [inventory]);
    useEffect(() => { localStorage.setItem('savedOrders', JSON.stringify(savedOrders)); }, [savedOrders]);
    useEffect(() => { localStorage.setItem('purchaseInvoices', JSON.stringify(purchaseInvoices)); }, [purchaseInvoices]);
    useEffect(() => { localStorage.setItem('unitDefinitions', JSON.stringify(unitDefinitions)); }, [unitDefinitions]);
    useEffect(() => { localStorage.setItem('vendors', JSON.stringify(vendors)); }, [vendors]);
    useEffect(() => { localStorage.setItem('currentOrder', JSON.stringify(currentOrderItems)); }, [currentOrderItems]);
    useEffect(() => { localStorage.setItem('incomingOrders', JSON.stringify(incomingOrders)); }, [incomingOrders]);


    const handleLogin = (loggedInUser: User) => {
        setUser(loggedInUser);
    };

    const handleLogout = () => {
        logout();
        setUser(null);
    };

    const handleConfirmOrder = useCallback((items: OrderItem[]) => {
        if (items.length === 0 || !user) return;

        const subTotal = items.reduce((sum, item) => sum + item.quantity * item.baseUnitPrice, 0);
        const totalVat = items.reduce((sum, item) => sum + item.quantity * (item.unitPrice - item.baseUnitPrice), 0);
        const grandTotal = subTotal + totalVat;
        const totalCost = items.reduce((sum, item) => sum + item.quantity * item.unitCostPrice, 0);
        const totalProfit = subTotal - totalCost;

        const newOrder: SavedOrder = {
            id: `ORD-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toLocaleString(),
            items,
            subTotal,
            totalVat,
            grandTotal,
            totalCost,
            totalProfit,
            status: 'unpaid',
            customerEmail: user.email,
            customerDetails: user,
        };

        // All new orders are considered "incoming" for the admin to review.
        setIncomingOrders(prev => [newOrder, ...prev]);
        
        // All orders, regardless of user, are saved to the main history
        setSavedOrders(prev => [newOrder, ...prev]);

        // Clear the current order from the POS page
        setCurrentOrderItems([]);

        const newInventory = [...inventory];
        items.forEach(orderItem => {
            const inventoryItem = newInventory.find(inv => inv.sku === orderItem.sku);
            if (inventoryItem) {
                let quantityToDeduct = orderItem.quantity;
                if (orderItem.unit !== inventoryItem.stockUnit && inventoryItem.conversions?.[orderItem.unit]) {
                    quantityToDeduct *= inventoryItem.conversions[orderItem.unit].factor;
                }
                inventoryItem.quantity -= quantityToDeduct;
            }
        });
        setInventory(newInventory);
    }, [inventory, setInventory, setSavedOrders, user]);
    
    const handleInventoryUpdateFromPurchase = (items: PurchaseInvoiceItem[], operation: 'add' | 'subtract') => {
        setInventory(prevInventory => {
            const inventoryMap = new Map(prevInventory.map(item => [item.sku, {...item}]));
            items.forEach(purchasedItem => {
                const existingItem = inventoryMap.get(purchasedItem.sku);

                if (existingItem) {
                    const factor = purchasedItem.purchaseUnit === existingItem.stockUnit 
                        ? 1 
                        : existingItem.conversions?.[purchasedItem.purchaseUnit]?.factor || 1;
                    
                    const quantityInStockUnits = purchasedItem.quantity * factor;
                    const change = operation === 'add' ? quantityInStockUnits : -quantityInStockUnits;

                    existingItem.quantity = (existingItem.quantity || 0) + change;
                    
                    if (operation === 'add') {
                        // Update cost and selling price, converting them to the base stock unit price
                        existingItem.costPrice = purchasedItem.costPrice / factor;
                        existingItem.sellingPrice = purchasedItem.sellingPrice / factor;
                    }
                    inventoryMap.set(purchasedItem.sku, existingItem);
                }
            });
            return Array.from(inventoryMap.values());
        });
    }

    const handleAddInvoice = (invoice: Omit<PurchaseInvoice, 'id'>, newProducts: InventoryItem[]) => {
      // First, add any newly defined products to the main inventory.
      // Their quantities will be adjusted in the next step.
      if (newProducts.length > 0) {
        setInventory(prev => {
            const inventoryMap = new Map(prev.map(item => [item.sku, item]));
            newProducts.forEach(p => {
                if (!inventoryMap.has(p.sku)) {
                    // Set initial quantity to 0, as handleInventoryUpdateFromPurchase will set the correct amount.
                    inventoryMap.set(p.sku, {...p, quantity: 0});
                }
            });
            return Array.from(inventoryMap.values());
        });
      }
      
      const newInvoice: PurchaseInvoice = { ...invoice, id: `INV-${Date.now().toString().slice(-4)}` };
      setPurchaseInvoices(prev => [newInvoice, ...prev]);
      handleInventoryUpdateFromPurchase(newInvoice.items, 'add');
    };

    const handleUpdateInvoice = (updatedInvoice: PurchaseInvoice, newProducts: InventoryItem[]) => {
      // Similar to add, first ensure any new products from the edit session are in inventory.
      if (newProducts.length > 0) {
        setInventory(prev => {
            const inventoryMap = new Map(prev.map(item => [item.sku, item]));
            newProducts.forEach(p => {
                if (!inventoryMap.has(p.sku)) {
                    inventoryMap.set(p.sku, {...p, quantity: 0});
                }
            });
            return Array.from(inventoryMap.values());
        });
      }

      const originalInvoice = purchaseInvoices.find(inv => inv.id === updatedInvoice.id);
      if (!originalInvoice) return;
      
      // Reverse the effect of the original invoice
      handleInventoryUpdateFromPurchase(originalInvoice.items, 'subtract');
      // Apply the effect of the new invoice
      handleInventoryUpdateFromPurchase(updatedInvoice.items, 'add');
      
      setPurchaseInvoices(prev => prev.map(inv => inv.id === updatedInvoice.id ? updatedInvoice : inv));
    };

    const handleDeleteInvoice = (id: string) => {
      const invoiceToDelete = purchaseInvoices.find(inv => inv.id === id);
      if (invoiceToDelete) {
        handleInventoryUpdateFromPurchase(invoiceToDelete.items, 'subtract');
      }
      setPurchaseInvoices(prev => prev.filter(inv => inv.id !== id));
    };

    const handleSaveVendor = (vendor: Vendor) => {
        setVendors(prev => {
            const existingIndex = prev.findIndex(v => v.id === vendor.id);
            if (existingIndex > -1) {
                const updated = [...prev];
                updated[existingIndex] = vendor;
                return updated;
            }
            return [...prev, vendor];
        });
    };

    const handleDeleteVendor = (vendorId: string) => {
        setVendors(prev => prev.filter(v => v.id !== vendorId));
    };

    if (!user) {
        return <Login onLogin={handleLogin} />;
    }

    const renderPage = () => {
        switch (page) {
            case 'dashboard':
                return <DashboardPage user={user} inventory={inventory} savedOrders={savedOrders} incomingOrders={incomingOrders} setIncomingOrders={setIncomingOrders} />;
            case 'customer-dashboard':
                return <CustomerDashboardPage user={user} savedOrders={savedOrders} setActivePage={setPage} />;
            case 'point-of-sale':
                return <PointOfSalePage 
                            inventory={inventory} 
                            onConfirmOrder={handleConfirmOrder} 
                            currentOrderItems={currentOrderItems}
                            onCurrentOrderUpdate={setCurrentOrderItems}
                        />;
            case 'inventory':
                return <InventoryPage inventory={inventory} onInventoryUpdate={setInventory} unitDefinitions={unitDefinitions} onUnitDefinitionsUpdate={setUnitDefinitions} />;
            case 'purchases':
                return <PurchasesPage invoices={purchaseInvoices} inventoryItems={inventory} vendors={vendors} onAddInvoice={handleAddInvoice} onUpdateInvoice={handleUpdateInvoice} onDeleteInvoice={handleDeleteInvoice} onInventoryUpdate={setInventory} unitDefinitions={unitDefinitions} />;
            case 'customers':
                return <CustomersPage savedOrders={savedOrders} />;
            case 'vendors':
                return <VendorsPage vendors={vendors} onSave={handleSaveVendor} onDelete={handleDeleteVendor} purchaseInvoices={purchaseInvoices} />;
            case 'my-orders':
                return <MyOrdersPage user={user} savedOrders={savedOrders} />;
            default:
                return <div className="text-center p-8">Page not found. Select a page from the sidebar.</div>;
        }
    };

    return (
        <div className="flex flex-col h-screen bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200">
            <Header 
                user={user} 
                onLogout={handleLogout}
            />
            <main className="flex-1 overflow-y-auto">
                <div className="p-4 md:p-6">
                    {renderPage()}
                </div>
            </main>
            <Sidebar 
                activePage={page} 
                setActivePage={setPage} 
                userRole={user.role}
                incomingOrderCount={incomingOrders.length}
            />
        </div>
    );
};

export default App;