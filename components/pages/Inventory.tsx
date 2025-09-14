import React, { useState, useMemo, useCallback, useRef } from 'react';
import { InventoryItem, Product, ImportMode, UnitDefinition } from '../../types';
import AddNewProductModal from '../AddNewProductModal';
import ConfirmationModal from '../ConfirmationModal';
import ImportConfirmationModal from '../ImportConfirmationModal';
import AiImportConfirmationModal from '../AiImportConfirmationModal';
import ManageUnitsModal from '../ManageUnitsModal';
import AlertModal from '../AlertModal';
import { PlusIcon } from '../icons/PlusIcon';
import { EditIcon } from '../icons/EditIcon';
import { TrashIcon } from '../icons/TrashIcon';
import { ImportIcon } from '../icons/ImportIcon';
import { ExportIcon } from '../icons/ExportIcon';
import { SortIcon } from '../icons/SortIcon';
import { SparkleIcon } from '../icons/SparkleIcon';
import { ImageIcon } from '../icons/ImageIcon';
import { CogIcon } from '../icons/CogIcon';

interface InventoryPageProps {
  inventory: InventoryItem[];
  onInventoryUpdate: (inventory: InventoryItem[]) => void;
  unitDefinitions: UnitDefinition[];
  onUnitDefinitionsUpdate: (units: UnitDefinition[]) => void;
}

type SortKey = keyof InventoryItem;
type SortDirection = 'ascending' | 'descending';

const InventoryPage: React.FC<InventoryPageProps> = ({ inventory, onInventoryUpdate, unitDefinitions, onUnitDefinitionsUpdate }) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<InventoryItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importedFileName, setImportedFileName] = useState('');
  const [importedData, setImportedData] = useState<InventoryItem[]>([]);
  const [isAiImportModalOpen, setIsAiImportModalOpen] = useState(false);
  const [isUnitsModalOpen, setIsUnitsModalOpen] = useState(false);
  const [alertInfo, setAlertInfo] = useState<{ title: string; message: string } | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection } | null>(null);
  
  const [columnWidths, setColumnWidths] = useState({
    image: 64,
    sku: 180,
    description: 350,
    category: 150,
    barcode: 150,
    costPrice: 100,
    sellingPrice: 120,
    quantity: 80,
    actions: 100,
  });

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED' }).format(amount);
  };

  const uniqueCategories = useMemo(() => {
    const categories = new Set(inventory.map(item => item.category).filter(Boolean));
    return ['', ...Array.from(categories)];
  }, [inventory]);

  const sortedAndFilteredInventory = useMemo(() => {
    let items = [...inventory];
    
    if (categoryFilter) {
      items = items.filter(item => item.category === categoryFilter);
    }

    if (searchTerm) {
      const lowercasedTerm = searchTerm.toLowerCase();
      items = items.filter(item =>
        item.sku.toLowerCase().includes(lowercasedTerm) ||
        item.description.toLowerCase().includes(lowercasedTerm) ||
        item.barcode?.toLowerCase().includes(lowercasedTerm)
      );
    }

    if (sortConfig !== null) {
      items.sort((a, b) => {
        const valA = a[sortConfig.key];
        const valB = b[sortConfig.key];
        
        if (valA === undefined || valA === null) return 1;
        if (valB === undefined || valB === null) return -1;

        if (valA < valB) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (valA > valB) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }

    return items;
  }, [inventory, searchTerm, sortConfig, categoryFilter]);

  const requestSort = (key: SortKey) => {
    let direction: SortDirection = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>, columnKey: keyof typeof columnWidths) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = columnWidths[columnKey];
    
    const handleMouseMove = (event: MouseEvent) => {
        const dx = event.clientX - startX;
        const newWidth = startWidth + dx;
        if (newWidth > 50) { // minimum width 50px
            setColumnWidths(prev => ({ ...prev, [columnKey]: newWidth }));
        }
    };
    
    const handleMouseUp = () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, [columnWidths]);

  const handleSaveProduct = (product: Product) => {
    let updatedInventory;
    if (inventory.some(item => item.sku === product.sku)) { // Editing
      updatedInventory = inventory.map(item =>
        item.sku === product.sku ? { ...item, ...product } : item
      );
    } else { // Adding
      updatedInventory = [...inventory, product];
    }
    onInventoryUpdate(updatedInventory);
  };
  
  const handleDeleteConfirm = () => {
    if (itemToDelete) {
      onInventoryUpdate(inventory.filter(item => item.sku !== itemToDelete.sku));
      setItemToDelete(null);
    }
  };
  
  const handleEditClick = (item: InventoryItem) => {
      setItemToEdit(item);
      setIsAddModalOpen(true);
  };
  
  const handleAddNewClick = () => {
      setItemToEdit(null);
      setIsAddModalOpen(true);
  };

  const handleExportCSV = () => {
    const headers = ['sku', 'description', 'costPrice', 'sellingPrice', 'quantity', 'stockUnit', 'category', 'subcategory', 'barcode', 'imageUrl', 'vatApplicable'];
    const csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(',') + '\n'
      + inventory.map(e => headers.map(header => e[header as keyof InventoryItem] ?? '').join(',')).join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "inventory.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      setImportedFileName(file.name);
      
      const reader = new FileReader();
      reader.onload = (e) => {
          const text = e.target?.result as string;
          try {
              const rows = text.split('\n').filter(row => row.trim() !== '');
              const headers = rows[0].split(',').map(h => h.trim());
              const requiredHeaders = ['sku', 'description', 'sellingPrice', 'quantity'];
              if (!requiredHeaders.every(h => headers.includes(h))) {
                  setAlertInfo({ title: "Import Error", message: "Invalid CSV format. Must contain columns: sku, description, sellingPrice, quantity" });
                  return;
              }
              
              const headerMap: { [key in keyof InventoryItem]?: number } & { vatApplicable?: number } = {
                sku: headers.indexOf('sku'),
                description: headers.indexOf('description'),
                costPrice: headers.indexOf('costPrice'),
                sellingPrice: headers.indexOf('sellingPrice'),
                quantity: headers.indexOf('quantity'),
                stockUnit: headers.indexOf('stockUnit'),
                category: headers.indexOf('category'),
                subcategory: headers.indexOf('subcategory'),
                barcode: headers.indexOf('barcode'),
                imageUrl: headers.indexOf('imageUrl'),
                vatApplicable: headers.indexOf('vatApplicable'),
              };
              
              const parsedData: InventoryItem[] = rows.slice(1).map(row => {
                  const values = row.split(',');
                  return {
                      sku: values[headerMap.sku!].trim(),
                      description: values[headerMap.description!].trim(),
                      costPrice: headerMap.costPrice! > -1 ? parseFloat(values[headerMap.costPrice!]) : 0,
                      sellingPrice: parseFloat(values[headerMap.sellingPrice!]),
                      quantity: parseInt(values[headerMap.quantity!], 10),
                      stockUnit: headerMap.stockUnit! > -1 ? values[headerMap.stockUnit!].trim() : 'pcs',
                      category: headerMap.category! > -1 ? values[headerMap.category!].trim() : '',
                      subcategory: headerMap.subcategory! > -1 ? values[headerMap.subcategory!].trim() : '',
                      barcode: headerMap.barcode! > -1 ? values[headerMap.barcode!].trim() : '',
                      imageUrl: headerMap.imageUrl! > -1 ? values[headerMap.imageUrl!].trim() : '',
                      vatApplicable: headerMap.vatApplicable! > -1 ? values[headerMap.vatApplicable!].trim().toLowerCase() === 'true' : false,
                  };
              }).filter(item => item.sku); // Ensure item has a SKU
              setImportedData(parsedData);
              setIsImportModalOpen(true);
          } catch (error) {
              setAlertInfo({ title: "Import Error", message: "Failed to parse the selected CSV file. Please check its format and try again." });
              console.error(error);
          }
      };
      reader.readAsText(file);
      // Reset file input value to allow re-uploading the same file
      if(event.target) event.target.value = '';
  };

  const handleImportConfirm = (mode: ImportMode) => {
      if (mode === 'replace') {
          onInventoryUpdate(importedData);
      } else { // merge
          const inventoryMap = new Map(inventory.map(item => [item.sku, item]));
          importedData.forEach(newItem => {
              const existingItem = inventoryMap.get(newItem.sku);
              if (existingItem) {
                  // CSV import doesn't provide conversion data, so we must preserve existing conversions.
                  inventoryMap.set(newItem.sku, { ...existingItem, ...newItem, conversions: existingItem.conversions });
              } else {
                  // New items from CSV need a default, empty conversions object.
                  inventoryMap.set(newItem.sku, { ...newItem, conversions: {} });
              }
          });
          onInventoryUpdate(Array.from(inventoryMap.values()));
      }
      setIsImportModalOpen(false);
      setImportedData([]);
      setImportedFileName('');
  };
  
  const handleAiImportConfirm = (mode: ImportMode, items: InventoryItem[]) => {
    if (mode === 'replace') {
        onInventoryUpdate(items);
    } else { // merge
        const inventoryMap = new Map(inventory.map(item => [item.sku, item]));
        items.forEach(newItem => {
            const existingItem = inventoryMap.get(newItem.sku);
            if (existingItem) {
                // AI-processed items have an empty 'conversions' object. Preserve existing conversions if the new one is empty.
                const mergedItem = { ...existingItem, ...newItem };
                if (!newItem.conversions || Object.keys(newItem.conversions).length === 0) {
                    mergedItem.conversions = existingItem.conversions;
                }
                inventoryMap.set(newItem.sku, mergedItem);
            } else {
                inventoryMap.set(newItem.sku, newItem); // New items from AI already have the conversions property initialized.
            }
        });
        onInventoryUpdate(Array.from(inventoryMap.values()));
    }
    setIsAiImportModalOpen(false);
  };
  
  const ResizableHeader: React.FC<{
    columnKey: keyof typeof columnWidths;
    isSortable?: boolean;
    sortKey?: SortKey;
    children: React.ReactNode;
    className?: string;
  }> = ({ columnKey, isSortable, sortKey, children, className }) => {
      const width = columnWidths[columnKey];

      return (
          <th
              scope="col"
              className={`px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider relative select-none`}
              style={{ width: `${width}px` }}
          >
              <div className={`flex items-center ${className?.includes('text-right') ? 'justify-end' : 'justify-start'}`}>
                  {isSortable && sortKey ? (
                      <button className="flex items-center gap-2" onClick={() => requestSort(sortKey)}>
                          {children}
                          <SortIcon
                              className="w-3 h-3"
                              direction={sortConfig?.key === sortKey ? sortConfig.direction : undefined}
                          />
                      </button>
                  ) : (
                      children
                  )}
              </div>
              <div
                  className="absolute top-0 right-0 h-full w-2 cursor-col-resize group"
                  onMouseDown={(e) => handleMouseDown(e, columnKey)}
              >
                  <div className="w-px h-1/2 my-auto bg-slate-300 dark:bg-slate-600 group-hover:bg-brand-secondary transition-colors" />
              </div>
          </th>
      );
  };

  return (
    <>
      <div className="bg-white dark:bg-slate-800 p-4 md:p-6 rounded-lg shadow-lg">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-4">
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">
            Inventory Master
          </h2>
          <div className="flex items-center gap-2 flex-wrap">
             <button onClick={() => setIsUnitsModalOpen(true)} className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition">
                <CogIcon className="w-4 h-4" />
                Manage Units
            </button>
             <button onClick={() => setIsAiImportModalOpen(true)} className="flex items-center gap-2 px-3 py-2 bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-300 text-sm font-semibold rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900 transition">
                <SparkleIcon className="w-4 h-4" />
                AI Import
            </button>
            <input type="file" ref={fileInputRef} onChange={handleFileImport} accept=".csv" className="hidden" />
            <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-3 py-2 bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-300 text-sm font-semibold rounded-lg hover:bg-green-200 dark:hover:bg-green-900 transition">
                <ImportIcon className="w-4 h-4" />
                Import
            </button>
             <button onClick={handleExportCSV} className="flex items-center gap-2 px-3 py-2 bg-yellow-100 dark:bg-yellow-900/50 text-yellow-700 dark:text-yellow-300 text-sm font-semibold rounded-lg hover:bg-yellow-200 dark:hover:bg-yellow-900 transition">
                <ExportIcon className="w-4 h-4" />
                Export
            </button>
            <button onClick={handleAddNewClick} className="flex items-center gap-2 px-3 py-2 bg-brand-primary text-white text-sm font-semibold rounded-lg hover:bg-blue-900 transition">
              <PlusIcon className="w-4 h-4" />
              New Product
            </button>
          </div>
        </div>
        
        <div className="flex flex-col md:flex-row gap-4 mb-4">
            <input
                type="text"
                placeholder="Search by SKU, description, or barcode..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full md:w-1/3 px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm"
            />
            <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full md:w-1/4 px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm"
            >
                {uniqueCategories.map(cat => (
                    <option key={cat} value={cat}>{cat || 'All Categories'}</option>
                ))}
            </select>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
            {sortedAndFilteredInventory.map(item => (
                <div key={item.sku} className="bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg shadow">
                    <div className="flex gap-3">
                        {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.description} className="h-16 w-16 rounded-md object-cover flex-shrink-0" />
                        ) : (
                            <div className="h-16 w-16 rounded-md bg-slate-200 dark:bg-slate-700 flex items-center justify-center flex-shrink-0">
                                <ImageIcon className="h-8 w-8 text-slate-400" />
                            </div>
                        )}
                        <div className="flex-grow">
                            <p className="font-bold text-slate-800 dark:text-slate-100">{item.description}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{item.sku}</p>
                            <p className="text-sm text-slate-600 dark:text-slate-300">{item.category}</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                        <div className="text-center">
                            <p className="text-xs text-slate-500">Cost</p>
                            <p className="font-semibold text-slate-700 dark:text-slate-200">{formatCurrency(item.costPrice || 0)}</p>
                        </div>
                        <div className="text-center">
                            <p className="text-xs text-slate-500">Sell Price</p>
                            <p className="font-semibold text-slate-700 dark:text-slate-200">{formatCurrency(item.sellingPrice || 0)}</p>
                        </div>
                        <div className="text-center">
                            <p className="text-xs text-slate-500">Quantity</p>
                            <p className="font-semibold text-slate-700 dark:text-slate-200">{item.quantity}</p>
                        </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                        <button onClick={() => handleEditClick(item)} className="text-brand-secondary hover:text-blue-700 p-2"><EditIcon className="w-5 h-5"/></button>
                        <button onClick={() => setItemToDelete(item)} className="text-red-500 hover:text-red-700 p-2"><TrashIcon className="w-5 h-5"/></button>
                    </div>
                </div>
            ))}
        </div>


        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full divide-y divide-slate-200 dark:divide-slate-700" style={{ tableLayout: 'fixed' }}>
            <thead className="bg-slate-100 dark:bg-slate-700">
              <tr>
                <ResizableHeader columnKey="image" className="text-left"><></></ResizableHeader>
                <ResizableHeader columnKey="sku" isSortable sortKey="sku" className="text-left">SKU</ResizableHeader>
                <ResizableHeader columnKey="description" isSortable sortKey="description" className="text-left">Description</ResizableHeader>
                <ResizableHeader columnKey="category" isSortable sortKey="category" className="text-left">Category</ResizableHeader>
                <ResizableHeader columnKey="barcode" isSortable sortKey="barcode" className="text-left">Barcode</ResizableHeader>
                <ResizableHeader columnKey="costPrice" isSortable sortKey="costPrice" className="text-right">Cost Price</ResizableHeader>
                <ResizableHeader columnKey="sellingPrice" isSortable sortKey="sellingPrice" className="text-right">Selling Price</ResizableHeader>
                <ResizableHeader columnKey="quantity" isSortable sortKey="quantity" className="text-right">Qty</ResizableHeader>
                <ResizableHeader columnKey="actions" className="text-right">Actions</ResizableHeader>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
              {sortedAndFilteredInventory.map(item => (
                <tr key={item.sku}>
                  <td className="px-4 py-2">
                    {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.description} className="h-10 w-10 rounded-md object-cover" />
                    ) : (
                        <div className="h-10 w-10 rounded-md bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
                            <ImageIcon className="h-5 w-5 text-slate-400" />
                        </div>
                    )}
                  </td>
                  <td className="px-4 py-4 text-sm font-medium text-slate-900 dark:text-slate-100 break-words">{item.sku}</td>
                  <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300 break-words">{item.description}</td>
                  <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300 break-words">
                    {item.category}
                    {item.subcategory && <span className="text-slate-400"> / {item.subcategory}</span>}
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-500 dark:text-slate-400 font-mono break-words">{item.barcode}</td>
                  <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300 text-right">{formatCurrency(item.costPrice || 0)}</td>
                  <td className="px-4 py-4 text-sm text-slate-800 dark:text-slate-200 font-semibold text-right">{formatCurrency(item.sellingPrice || 0)}</td>
                  <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-300 text-right">{item.quantity}</td>
                  <td className="px-4 py-4 text-sm font-medium text-right">
                    <button onClick={() => handleEditClick(item)} className="text-brand-secondary hover:text-blue-700 p-1"><EditIcon className="w-4 h-4"/></button>
                    <button onClick={() => setItemToDelete(item)} className="text-red-500 hover:text-red-700 p-1 ml-2"><TrashIcon className="w-4 h-4"/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      
      <AddNewProductModal 
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleSaveProduct}
        itemToEdit={itemToEdit}
        unitDefinitions={unitDefinitions}
      />
      <ConfirmationModal
        isOpen={!!itemToDelete}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Product"
        message={`Are you sure you want to delete "${itemToDelete?.description}"? This action cannot be undone.`}
        confirmButtonText="Delete"
      />
      <ImportConfirmationModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onConfirm={handleImportConfirm}
        fileName={importedFileName}
      />
      <AiImportConfirmationModal
        isOpen={isAiImportModalOpen}
        onClose={() => setIsAiImportModalOpen(false)}
        onConfirm={handleAiImportConfirm}
      />
      <ManageUnitsModal
        isOpen={isUnitsModalOpen}
        onClose={() => setIsUnitsModalOpen(false)}
        units={unitDefinitions}
        onSave={onUnitDefinitionsUpdate}
        inventory={inventory}
      />
       <AlertModal
            isOpen={!!alertInfo}
            onClose={() => setAlertInfo(null)}
            title={alertInfo?.title || ''}
            message={alertInfo?.message || ''}
        />
    </>
  );
};

export default InventoryPage;