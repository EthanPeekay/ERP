import React, { useState, useEffect } from "react";
import { LogIn, Eye, EyeOff, ShieldAlert, AlertCircle, Sparkles } from "lucide-react";
import Sidebar from "./components/Sidebar";
import BottomNav from "./components/BottomNav";
import TopBar from "./components/TopBar";
import Dashboard from "./components/Dashboard";
import Invoices from "./components/Invoices";
import Orders from "./components/Orders";
import Quotations from "./components/Quotations";
import Customers from "./components/Customers";
import Receipts from "./components/Receipts";
import Expenditures from "./components/Expenditures";
import Accounts from "./components/Accounts";
import Inventory from "./components/Inventory";
import Reports from "./components/Reports";
import Settings from "./components/Settings";
import AdminConfirmModal from "./components/AdminConfirmModal";
import AuditLogs from "./components/AuditLogs";

import { Invoice, Order, Customer, Expense, InventoryItem, Receipt, User, Role, Quotation, QuotationStatus } from "./types";
import { LOGO_URL, fmt, apiFetch } from "./utils";

const fetch = apiFetch;

export default function App() {
  // Authentication states
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // App Layout States
  const [currentPage, setCurrentPage] = useState("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Database lists
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);

  // Administrative Delete Confirmation States
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [recordToDeleteLabel, setRecordToDeleteLabel] = useState("");
  const [activeDeleteHandler, setActiveDeleteHandler] = useState<(() => void) | null>(null);

  // Toast notifications states
  const [toastMessage, setToastMessage] = useState("");
  const [toastSuccess, setToastSuccess] = useState(true);

  // Presets trigger from Invoices page shortcut to pre-fill Receipts page
  const [invoiceReceiptPreset, setInvoiceReceiptPreset] = useState<Invoice | null>(null);

  // Shortcuts from Customers page to pre-open Invoice or Receipts pages
  const [invoiceCustomerPresetId, setInvoiceCustomerPresetId] = useState<string | null>(null);
  const [receiptCustomerPresetId, setReceiptCustomerPresetId] = useState<string | null>(null);

  // Dynamic user profiles list for login dropdown
  const [usersList, setUsersList] = useState<{ username: string; label: string; role: Role }[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch the registered user profiles
  const fetchUsersList = async () => {
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        setUsersList(data);
      }
    } catch (e) {
      console.error("Failed to fetch user profiles for login", e);
    }
  };

  // 1. Fetch data from backend on startup or when logged in
  const fetchDbData = async (quiet = false) => {
    if (!quiet) setIsRefreshing(true);
    try {
      const res = await fetch("/api/data");
      if (res.ok) {
        const data = await res.json();
        setInvoices(data.invoices || []);
        setOrders(data.orders || []);
        setQuotations(data.quotations || []);
        setCustomers(data.customers || []);
        setExpenses(data.expenses || []);
        setInventory(data.inventory || []);
        setReceipts(data.receipts || []);
      }
    } catch (err) {
      console.error("Failed to load ERP server database.", err);
    } finally {
      if (!quiet) setIsRefreshing(false);
    }
  };

  const handleManualRefresh = async () => {
    await fetchDbData();
    triggerToast("Database synchronized successfully!", true);
  };

  useEffect(() => {
    // Attempt automatic session restore
    const cachedUser = localStorage.getItem("medawa_erp_user");
    if (cachedUser) {
      try {
        const parsed = JSON.parse(cachedUser);
        const allowed = parsed.allowedPages || parsed.pages || [];
        const finalUser = { ...parsed, allowedPages: allowed };
        setCurrentUser(finalUser);
        setCurrentPage(allowed[0] || "dashboard");

        // Background session sync to fetch latest privileges from DB
        fetch("/api/auth/me")
          .then((res) => {
            if (res.ok) return res.json();
            throw new Error("Local session stale");
          })
          .then((data) => {
            if (data && data.user) {
              const freshAllowed = data.user.allowedPages || data.user.pages || [];
              const freshUser = { ...data.user, allowedPages: freshAllowed };
              setCurrentUser(freshUser);
              localStorage.setItem("medawa_erp_user", JSON.stringify(freshUser));
            }
          })
          .catch((err) => {
            console.warn("Session restore sync skipped or offline:", err);
          });
      } catch (err) {
        localStorage.removeItem("medawa_erp_user");
      }
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchDbData();
    } else {
      fetchUsersList();
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    
    // Periodically sync/pull database changes from other devices every 15 seconds
    const interval = setInterval(() => {
      fetchDbData(true);
    }, 15000);
    
    return () => clearInterval(interval);
  }, [currentUser]);

  // Display toast notice helper
  const triggerToast = (msg: string, success: boolean = true) => {
    setToastMessage(msg);
    setToastSuccess(success);
    setTimeout(() => {
      setToastMessage("");
    }, 3000);
  };

  // 2. Action Handlers (Calling actual backend endpoints)

  // LOGINS
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput) {
      setLoginError("Please pick a user role account.");
      return;
    }
    if (!passwordInput) {
      setLoginError("Please enter your account password.");
      return;
    }

    setLoginLoading(true);
    setLoginError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: usernameInput, password: passwordInput }),
      });

      if (res.ok) {
        const data = await res.json();
        const allowed = data.user.allowedPages || data.user.pages || [];
        const finalUser = { ...data.user, allowedPages: allowed };
        setCurrentUser(finalUser);
        localStorage.setItem("medawa_erp_user", JSON.stringify(finalUser));
        setCurrentPage(allowed[0] || "dashboard");
        triggerToast(`Welcome back, ${data.user.label}!`);
      } else {
        const errData = await res.json();
        setLoginError(errData.error || "Incorrect password.");
      }
    } catch (err) {
      setLoginError("Failed to connect to ERP server.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("medawa_erp_user");
    localStorage.removeItem("medawa_admin_pwd");
    setUsernameInput("");
    setPasswordInput("");
    setLoginError("");
    setCurrentPage("dashboard");
    triggerToast("Signed out successfully.");
  };

  // SECURE RELATIONAL ACTIONS (CRUD WITH DELETE RBAC LOCKS)

  // Add Invoice
  const handleAddInvoice = async (invFields: Omit<Invoice, "id">) => {
    const nextId = `INV-${String(invoices.length + 1).padStart(3, "0")}`;
    const newInvoice: Invoice = { id: nextId, ...invFields };

    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newInvoice),
      });

      if (res.ok) {
        triggerToast(`Invoice ${nextId} raised successfully!`);
        fetchDbData();
      }
    } catch (err) {
      triggerToast("Failed to record invoice.", false);
    }
  };

  // Delete Invoice (Admin-Guarded)
  const handleDeleteInvoice = (id: string) => {
    setRecordToDeleteLabel(`Invoice ${id}`);
    setActiveDeleteHandler(() => async () => {
      const cachedPct = localStorage.getItem("medawa_admin_pwd") || "";
      try {
        const res = await fetch(`/api/invoices/${id}`, {
          method: "DELETE",
          headers: { "x-admin-password": cachedPct },
        });

        if (res.ok) {
          triggerToast(`Invoice ${id} deleted successfully!`);
          setAdminModalOpen(false);
          fetchDbData();
        } else {
          triggerToast("Unauthorized. Administration privileges required.", false);
        }
      } catch (err) {
        triggerToast("Failed to delete record.", false);
      }
    });
    setAdminModalOpen(true);
  };

  // Update Invoice Status
  const handleUpdateInvoiceStatus = async (id: string, newStatus: any) => {
    const matched = invoices.find((i) => i.id === id);
    if (!matched) return;

    const updated: Invoice = { ...matched, status: newStatus };

    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });

      if (res.ok) {
        triggerToast(`Invoice ${id} status updated to ${newStatus}.`);
        fetchDbData();
      }
    } catch (err) {
      triggerToast("Failed to adjust parameter.", false);
    }
  };

  // Add Order
  const handleAddOrder = async (ordFields: Omit<Order, "id">) => {
    const nextId = `ORD-${String(orders.length + 1).padStart(3, "0")}`;
    const newOrder: Order = { id: nextId, ...ordFields };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newOrder),
      });

      if (res.ok) {
        triggerToast(`Order ${nextId} created successfully!`);
        fetchDbData();
      }
    } catch (err) {
      triggerToast("Failed to register order.", false);
    }
  };

  // Delete Order (Admin-Guarded)
  const handleDeleteOrder = (id: string) => {
    setRecordToDeleteLabel(`Order ${id}`);
    setActiveDeleteHandler(() => async () => {
      const cachedPct = localStorage.getItem("medawa_admin_pwd") || "";
      try {
        const res = await fetch(`/api/orders/${id}`, {
          method: "DELETE",
          headers: { "x-admin-password": cachedPct },
        });

        if (res.ok) {
          triggerToast(`Order ${id} deleted.`);
          setAdminModalOpen(false);
          fetchDbData();
        } else {
          triggerToast("Unauthorized.", false);
        }
      } catch (err) {
        triggerToast("Deletion failed.", false);
      }
    });
    setAdminModalOpen(true);
  };

  // Update Order Parameters
  const handleUpdateOrderStatus = async (updated: Order) => {
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });

      if (res.ok) {
        triggerToast(`Order ${updated.id} successfully updated.`);
        fetchDbData();
      }
    } catch (err) {
      triggerToast("Adjustment failed.", false);
    }
  };

  // Add Quotation
  const handleAddQuotation = async (qFields: Omit<Quotation, "id">) => {
    const nextId = `QT-${String(quotations.length + 1).padStart(3, "0")}`;
    const newQuotation: Quotation = { id: nextId, ...qFields };

    try {
      const res = await fetch("/api/quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newQuotation),
      });

      if (res.ok) {
        triggerToast(`Quotation ${nextId} created successfully!`);
        fetchDbData();
      }
    } catch (err) {
      triggerToast("Failed to register quotation.", false);
    }
  };

  // Delete Quotation (Admin-Guarded)
  const handleDeleteQuotation = (id: string) => {
    setRecordToDeleteLabel(`Quotation ${id}`);
    setActiveDeleteHandler(() => async () => {
      const cachedPct = localStorage.getItem("medawa_admin_pwd") || "";
      try {
        const res = await fetch(`/api/quotations/${id}`, {
          method: "DELETE",
          headers: { "x-admin-password": cachedPct },
        });

        if (res.ok) {
          triggerToast(`Quotation ${id} deleted.`);
          setAdminModalOpen(false);
          fetchDbData();
        } else {
          triggerToast("Unauthorized.", false);
        }
      } catch (err) {
        triggerToast("Deletion failed.", false);
      }
    });
    setAdminModalOpen(true);
  };

  // Update Quotation Status
  const handleUpdateQuotationStatus = async (id: string, status: QuotationStatus) => {
    const matched = quotations.find((q) => q.id === id);
    if (!matched) return;

    const updated: Quotation = { ...matched, status };

    try {
      const res = await fetch("/api/quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });

      if (res.ok) {
        triggerToast(`Quotation ${id} status edited to ${status}.`);
        fetchDbData();
      }
    } catch (err) {
      triggerToast("Failed to adjust parameter.", false);
    }
  };

  // Convert Quotation To Order
  const handleConvertQuotationToOrder = async (quote: Quotation) => {
    const nextOrderId = `ORD-${String(orders.length + 1).padStart(3, "0")}`;
    const newOrder: Order = {
      id: nextOrderId,
      custId: quote.custId,
      customer: quote.customer,
      addr: quote.addr || "",
      date: new Date().toISOString().split("T")[0],
      status: "pending",
      payStatus: "pending",
      payMethod: "",
      items: quote.items,
      notes: `Converted from Quotation ${quote.id}. ${quote.notes || ""}`
    };

    try {
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newOrder),
      });

      if (orderRes.ok) {
        const updatedQuote: Quotation = { ...quote, status: "approved" };
        await fetch("/api/quotations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedQuote),
        });

        triggerToast(`Quotation ${quote.id} converted to Sales Order ${nextOrderId}!`);
        setCurrentPage("orders");
        fetchDbData();
      } else {
        triggerToast("Failed to create Order from Quotation.", false);
      }
    } catch (err) {
      triggerToast("Conversion failed.", false);
    }
  };

  // Convert Quotation To Invoice
  const handleConvertQuotationToInvoice = async (quote: Quotation) => {
    const nextInvoiceId = `INV-${String(invoices.length + 1).padStart(3, "0")}`;
    const newInvoice: Invoice = {
      id: nextInvoiceId,
      custId: quote.custId,
      customer: quote.customer,
      addr: quote.addr || "",
      date: new Date().toISOString().split("T")[0],
      due: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      status: "pending",
      terms: "Net 30",
      items: quote.items,
      notes: `Converted from Quotation ${quote.id}. ${quote.notes || ""}`,
      invoiceType: "General Invoice",
      bankDetails: quote.bankDetails || ""
    };

    try {
      const invRes = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newInvoice),
      });

      if (invRes.ok) {
        const updatedQuote: Quotation = { ...quote, status: "approved" };
        await fetch("/api/quotations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedQuote),
        });

        triggerToast(`Quotation ${quote.id} converted to Active Invoice ${nextInvoiceId}!`);
        setCurrentPage("invoices");
        fetchDbData();
      } else {
        triggerToast("Failed to create Invoice from Quotation.", false);
      }
    } catch (err) {
      triggerToast("Conversion failed.", false);
    }
  };

  // Convert Order To Invoice
  const handleConvertOrderToInvoice = async (order: Order) => {
    const nextInvoiceId = `INV-${String(invoices.length + 1).padStart(3, "0")}`;
    const newInvoice: Invoice = {
      id: nextInvoiceId,
      custId: order.custId,
      customer: order.customer,
      addr: order.addr || "",
      date: new Date().toISOString().split("T")[0],
      due: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      status: "pending",
      terms: "Net 30",
      items: order.items,
      notes: `Generated from Sales Order ${order.id}. ${order.notes || ""}`,
      invoiceType: "General Invoice"
    };

    try {
      const invRes = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newInvoice),
      });

      if (invRes.ok) {
        // Also update order with invoice ref
        const updatedOrder: Order = {
          ...order,
          notes: `${order.notes || ""}\n[Invoiced: ${nextInvoiceId}]`.trim()
        };
        await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedOrder),
        });

        triggerToast(`Invoice ${nextInvoiceId} generated from Sales Order ${order.id}!`);
        setCurrentPage("invoices");
        fetchDbData();
      } else {
        triggerToast("Failed to create Invoice from Operations order.", false);
      }
    } catch (err) {
      triggerToast("Conversion failed.", false);
    }
  };

  // Add Customer CRM
  const handleAddCustomer = async (custFields: Omit<Customer, "id">): Promise<Customer | null> => {
    const nextId = `c${Date.now()}`;
    const newCustomer = { id: nextId, ...custFields };

    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCustomer),
      });

      if (res.ok) {
        triggerToast(`CRM profile for ${custFields.name} registered.`);
        await fetchDbData();
        return newCustomer;
      }
    } catch (err) {
      triggerToast("Creation failed.", false);
    }
    return null;
  };

  // Delete Customer (Admin-Guarded)
  const handleDeleteCustomer = (id: string, name: string) => {
    setRecordToDeleteLabel(`Client: ${name}`);
    setActiveDeleteHandler(() => async () => {
      const cachedPct = localStorage.getItem("medawa_admin_pwd") || "";
      try {
        const res = await fetch(`/api/customers/${id}`, {
          method: "DELETE",
          headers: { "x-admin-password": cachedPct },
        });

        if (res.ok) {
          triggerToast(`Customer ${name} profile removed.`);
          setAdminModalOpen(false);
          fetchDbData();
        }
      } catch (err) {
        triggerToast("Relational constraints prevented deletions.", false);
      }
    });
    setAdminModalOpen(true);
  };

  // Record Expense
  const handleAddExpense = async (expFields: Omit<Expense, "id">) => {
    const nextId = `exp${Date.now()}`;
    const newExpense = { id: nextId, ...expFields };

    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newExpense),
      });

      if (res.ok) {
        triggerToast(`Expenditure recorded: ${fmt(expFields.amount)} list.`);
        fetchDbData();
      }
    } catch (err) {
      triggerToast("Ledger registration failed.", false);
    }
  };

  // Delete Expense (Admin-Guarded)
  const handleDeleteExpense = (id: string, desc: string) => {
    setRecordToDeleteLabel(`Expense: ${desc}`);
    setActiveDeleteHandler(() => async () => {
      const cachedPct = localStorage.getItem("medawa_admin_pwd") || "";
      try {
        const res = await fetch(`/api/expenses/${id}`, {
          method: "DELETE",
          headers: { "x-admin-password": cachedPct },
        });

        if (res.ok) {
          triggerToast("Ledger entry removed.");
          setAdminModalOpen(false);
          fetchDbData();
        }
      } catch (err) {
        triggerToast("Failed.", false);
      }
    });
    setAdminModalOpen(true);
  };

  // Add or Update Inventory Item
  const handleAddInventoryItem = async (itemFields: Omit<InventoryItem, "id"> & { id?: string }) => {
    const isUpdate = !!itemFields.id;
    const itemToSubmit = isUpdate ? itemFields : { id: `v${Date.now()}`, ...itemFields };

    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(itemToSubmit),
      });

      const responseData = await res.json();

      if (res.ok) {
        triggerToast(isUpdate ? `Catalog item "${itemFields.name}" updated successfully.` : `Catalog item "${itemFields.name}" added.`);
        fetchDbData();
      } else {
        triggerToast(responseData.error || "Entry failed.", false);
      }
    } catch (err) {
      triggerToast("Entry failed.", false);
    }
  };

  // Delete Catalog Item (Admin-Guarded)
  const handleDeleteInventoryItem = (id: string, name: string) => {
    setRecordToDeleteLabel(`Product: ${name}`);
    setActiveDeleteHandler(() => async () => {
      const cachedPct = localStorage.getItem("medawa_admin_pwd") || "";
      try {
        const res = await fetch(`/api/inventory/${id}`, {
          method: "DELETE",
          headers: { "x-admin-password": cachedPct },
        });

        if (res.ok) {
          triggerToast(`Product ${name} deleted from catalog.`);
          setAdminModalOpen(false);
          fetchDbData();
        }
      } catch (err) {
        triggerToast("Inventory dependencies exist.", false);
      }
    });
    setAdminModalOpen(true);
  };

  // Add Receipt Inward Inflow (Triggers stock deduction and linked invoice paid clearances automatically in backend)
  const handleAddReceipt = async (rctFields: Omit<Receipt, "id">) => {
    const nextId = `RCT-${String(receipts.length + 1).padStart(3, "0")}`;
    const newReceipt = { id: nextId, ...rctFields };

    try {
      const res = await fetch("/api/receipts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newReceipt),
      });

      if (res.ok) {
        triggerToast(`Receipt ${nextId} issued. Inflow processed.`);
        fetchDbData();
      }
    } catch (err) {
      triggerToast("Processing failed.", false);
    }
  };

  // Delete Receipt Rollback (Admin-Guarded — restores inventory levels and reverts invoice to pending in Express backend automatically)
  const handleDeleteReceipt = (id: string, desc: string) => {
    setRecordToDeleteLabel(`Receipt Ledger Rollback: ${desc}`);
    setActiveDeleteHandler(() => async () => {
      const cachedPct = localStorage.getItem("medawa_admin_pwd") || "";
      try {
        const res = await fetch(`/api/receipts/${id}`, {
          method: "DELETE",
          headers: { "x-admin-password": cachedPct },
        });

        if (res.ok) {
          triggerToast(`Receipt ${id} cancelled. Stock and billing recovered.`);
          setAdminModalOpen(false);
          fetchDbData();
        }
      } catch (err) {
        triggerToast("Relational rollbacks failed.", false);
      }
    });
    setAdminModalOpen(true);
  };

  // Handles Shortcut from Invoice to Receipts Pre-fill
  const handleSelectInvoiceForReceipt = (inv: Invoice) => {
    setInvoiceReceiptPreset(inv);
    setCurrentPage("receipts");
  };

  // Draw Page View Based on allowed navigation
  const renderCurrentView = () => {
    const viewProps = {
      dashboard: (
        <Dashboard
          invoices={invoices}
          orders={orders}
          receipts={receipts}
          inventory={inventory}
          expenses={expenses}
          onPageChange={setCurrentPage}
        />
      ),
      invoices: (
        <Invoices
          invoices={invoices}
          customers={customers}
          inventory={inventory}
          onAddInvoice={handleAddInvoice}
          onDeleteInvoice={handleDeleteInvoice}
          onUpdateInvoiceStatus={handleUpdateInvoiceStatus}
          onSelectInvoiceForReceipt={handleSelectInvoiceForReceipt}
          onAddCustomer={handleAddCustomer}
          initialCustId={invoiceCustomerPresetId}
          onClearCustPreset={() => setInvoiceCustomerPresetId(null)}
          isAdmin={currentUser?.role === "admin"}
        />
      ),
      orders: (
        <Orders
          orders={orders}
          customers={customers}
          inventory={inventory}
          onAddOrder={handleAddOrder}
          onDeleteOrder={handleDeleteOrder}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onConvertOrderToInvoice={handleConvertOrderToInvoice}
          isAdmin={currentUser?.role === "admin"}
        />
      ),
      quotations: (
        <Quotations
          quotations={quotations}
          customers={customers}
          inventory={inventory}
          onAddQuotation={handleAddQuotation}
          onDeleteQuotation={handleDeleteQuotation}
          onUpdateQuotationStatus={handleUpdateQuotationStatus}
          onConvertQuotationToOrder={handleConvertQuotationToOrder}
          onConvertQuotationToInvoice={handleConvertQuotationToInvoice}
          onAddCustomer={handleAddCustomer}
          isAdmin={currentUser?.role === "admin"}
        />
      ),
      customers: (
        <Customers
          customers={customers}
          invoices={invoices}
          onAddCustomer={handleAddCustomer}
          onDeleteCustomer={handleDeleteCustomer}
          onSelectCustomerForInvoice={(cId) => {
            setInvoiceCustomerPresetId(cId);
            setCurrentPage("invoices");
          }}
          onSelectCustomerForReceipt={(cId) => {
            setReceiptCustomerPresetId(cId);
            setCurrentPage("receipts");
          }}
          isAdmin={currentUser?.role === "admin"}
        />
      ),
      receipts: (
        <Receipts
          receipts={receipts}
          invoices={invoices}
          customers={customers}
          inventory={inventory}
          onAddReceipt={handleAddReceipt}
          onDeleteReceipt={handleDeleteReceipt}
          selectedInvoicePreset={invoiceReceiptPreset}
          onClearInvoicePreset={() => setInvoiceReceiptPreset(null)}
          onAddCustomer={handleAddCustomer}
          initialCustId={receiptCustomerPresetId}
          onClearCustPreset={() => setReceiptCustomerPresetId(null)}
          isAdmin={currentUser?.role === "admin"}
        />
      ),
      expenditures: (
        <Expenditures
          expenses={expenses}
          onAddExpense={handleAddExpense}
          onDeleteExpense={handleDeleteExpense}
          isAdmin={currentUser?.role === "admin"}
        />
      ),
      accounts: (
        <Accounts invoices={invoices} receipts={receipts} expenses={expenses} />
      ),
      inventory: (
        <Inventory
          inventory={inventory}
          onAddItem={handleAddInventoryItem}
          onDeleteItem={handleDeleteInventoryItem}
          isAdmin={currentUser?.role === "admin"}
        />
      ),
      reports: <Reports invoices={invoices} receipts={receipts} expenses={expenses} />,
      settings: (
        <Settings
          currentUser={currentUser}
          onToast={triggerToast}
        />
      ),
      logs: (
        <AuditLogs
          currentUser={currentUser}
          onToast={triggerToast}
        />
      ),
    };

    return (viewProps as any)[currentPage] || viewProps.dashboard;
  };

  const getPageTitleLabel = () => {
    const matched = [
      { id: "dashboard", label: "Dashboard Overview" },
      { id: "invoices", label: "Commercial Invoices Billing" },
      { id: "orders", label: "Customer Orders Fulfillment" },
      { id: "customers", label: "CRM Customers Profiles" },
      { id: "receipts", label: "Deposit Cash Receipts Log" },
      { id: "expenditures", label: "Business Expenditure Ledgers" },
      { id: "accounts", label: "Books of Accounts Sheets" },
      { id: "inventory", label: "Warehouse stock Catalog" },
      { id: "reports", label: "Fiscal Trends & Reports Analysis" },
      { id: "settings", label: "System Administration & Settings" },
      { id: "logs", label: "User Activities & System Audit Logs" },
    ].find((p) => p.id === currentPage);
    return matched?.label || "ERP Overview";
  };

  const handleAdminModalConfirmSubmit = () => {
    if (activeDeleteHandler) {
      activeDeleteHandler();
    }
  };

  // Authentication Required Screen Layout
  if (!currentUser) {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl p-7 border border-slate-100 flex flex-col items-stretch text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-100/30 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-emerald-200/20 rounded-full blur-2xl pointer-events-none" />

          {/* Logo Brand Brand Details */}
          <div className="flex flex-col items-center gap-2 mb-6">
            <img src={LOGO_URL} alt="Company Logo" className="h-14 w-auto drop-shadow-sm" />
            <div>
              <h1 className="text-[#1a7a4a] text-lg font-black tracking-tight leading-none">
                MedAwa International
              </h1>
              <p className="text-[10px] text-slate-400 font-bold block mt-1 tracking-wider">
                PROSTHETICS, ORTHOTICS, WHEELCHAIRS
              </p>
            </div>
          </div>

          <h3 className="font-extrabold text-sm text-slate-800 tracking-wide uppercase mb-1">
            Sign In To Proceed
          </h3>
          <p className="text-xs text-slate-400 font-semibold mb-5">
            Clearance access for authorized personnel only.
          </p>

          <form onSubmit={handleLogin} className="space-y-4 text-left">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest pl-1">
                Authorized Account Role
              </label>
              <select
                required
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                className="w-full px-3 py-2 border.5 border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none"
              >
                <option value="">— Choose Role account —</option>
                {usersList.length > 0 ? (
                  usersList.map((u) => (
                    <option key={u.username} value={u.username}>
                      {u.label} ({u.role.toUpperCase()})
                    </option>
                  ))
                ) : (
                  <>
                    <option value="admin">Administrator (Full Access)</option>
                    <option value="finance">Finance Officer</option>
                    <option value="clinic">Clinical Staff</option>
                    <option value="inventory">Inventory Manager</option>
                  </>
                )}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest pl-1">
                Account password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter role account password..."
                  className="w-full pl-3 pr-10 py-2 border.5 border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full bg-[#1a7a4a] text-white hover:bg-[#115332] py-2.5 rounded-xl font-extrabold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <LogIn size={16} />
              <span>{loginLoading ? "Authenticating..." : "Authenticate"}</span>
            </button>
          </form>

          <div className="mt-6 text-[10px] text-emerald-200/50 font-bold bg-slate-900/10 py-1.5 rounded-lg">
            System Operations Suite · v2.0
          </div>
        </div>
      </div>
    );
  }

  // Authenticated ERP Workspace Shell Layout
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 relative selection:bg-emerald-100">
      {/* Toast popup alerts */}
      {toastMessage && (
        <div className="fixed bottom-16 sm:bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-800 text-white rounded-xl px-5 py-3 shadow-2xl flex items-center gap-2.5 z-[9999] transition-all duration-200 animate-in fade-in slide-in-from-bottom-5">
          <div className={`p-1 rounded-full text-white ${toastSuccess ? "bg-emerald-600" : "bg-red-600"}`}>
            {toastSuccess ? <Sparkles className="w-3.5 h-3.5 animate-pulse" /> : <AlertCircle className="w-3.5 h-3.5" />}
          </div>
          <span className="text-xs font-extrabold tracking-wide">{toastMessage}</span>
        </div>
      )}

      {/* Modern Desktop Navigation Sidebar */}
      <Sidebar
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        user={currentUser}
        onLogout={handleLogout}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Panel Content Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar 
          pageTitle={getPageTitleLabel()} 
          onOpenSidebar={() => setIsSidebarOpen(true)} 
          onRefresh={handleManualRefresh}
          isRefreshing={isRefreshing}
        />

        {/* Scrollable workspace viewport */}
        <main className="flex-1 overflow-y-auto px-4 py-6 md:p-6 bg-slate-50/50 pb-20 lg:pb-6">
          <div className="max-w-7xl mx-auto space-y-6">{renderCurrentView()}</div>
        </main>
      </div>

      {/* Responsive mobile navigational elements */}
      <BottomNav
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        allowedPages={currentUser.allowedPages}
        onOpenSidebar={() => setIsSidebarOpen(true)}
      />

      {/* Administrative authorization lock dialog */}
      <AdminConfirmModal
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        onConfirm={handleAdminModalConfirmSubmit}
        recordLabel={recordToDeleteLabel}
      />
    </div>
  );
}
