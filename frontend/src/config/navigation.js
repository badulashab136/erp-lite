// Sidebar menu for ERP Lite. English only. No ZATCA. No role rules yet.
// Matches the standalone sidebar.html. Each group has sub-items.

export const navigation = [
  { id: 'dashboard', label: 'Dashboard', items: [
    { id: 'executive-overview', label: 'Executive Overview' },
  ] },
  { id: 'sales', label: 'Sales', items: [
    { id: 'quotations', label: 'Quotations' },
    { id: 'sales-orders', label: 'Sales Orders' },
    { id: 'delivery-notes', label: 'Delivery Notes' },
    { id: 'tax-invoices', label: 'Tax Invoices' },
    { id: 'credit-notes', label: 'Credit Notes' },
  ] },
  { id: 'purchases', label: 'Purchases', items: [
    { id: 'purchase-orders', label: 'Purchase Orders' },
    { id: 'goods-received-notes', label: 'Goods Received' },
    { id: 'purchase-invoices', label: 'Purchase Invoices' },
    { id: 'debit-notes', label: 'Debit Notes' },
  ] },
  { id: 'inventory', label: 'Inventory', items: [
    { id: 'stock-items', label: 'Stock Items' },
    { id: 'warehouses', label: 'Warehouses' },
    { id: 'batches-expiry', label: 'Batches & Expiry' },
    { id: 'stock-adjustments', label: 'Adjustments' },
  ] },
  { id: 'accounting', label: 'Accounting', items: [
    { id: 'chart-of-accounts', label: 'Chart of Accounts' },
    { id: 'receipt-vouchers', label: 'Receipt Vouchers' },
    { id: 'payment-vouchers', label: 'Payment Vouchers' },
    { id: 'journal-entries', label: 'Journal Entries' },
    { id: 'cash-bank', label: 'Cash & Bank' },
  ] },
  { id: 'masters', label: 'Masters', items: [
    { id: 'customers', label: 'Customers' },
    { id: 'suppliers', label: 'Suppliers' },
    { id: 'price-lists', label: 'Price Lists' },
    { id: 'salesmen', label: 'Salesmen' },
  ] },
  { id: 'reports', label: 'Reports', items: [
    { id: 'profitability', label: 'Profitability' },
    { id: 'ar-ap-aging', label: 'AR/AP Aging' },
    { id: 'vat-return', label: 'VAT Return' },
    { id: 'salesman-analytics', label: 'Salesman Analytics' },
  ] },
  { id: 'settings', label: 'Settings', items: [
    { id: 'company-profile', label: 'Company Profile' },
    { id: 'org-chart', label: 'Organization Chart' },
    { id: 'backup-export', label: 'Backup & Export' },
  ] },
];

export const DEFAULT_SELECTION = { group: 'dashboard', item: 'executive-overview' };
