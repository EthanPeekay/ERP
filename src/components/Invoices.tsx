import React, { useState } from "react";
import { FileText, Search, Plus, Trash2, Printer, Check, Receipt, Info, HelpCircle } from "lucide-react";
import { Invoice, Customer, InventoryItem } from "../types";
import { fmt, fmtD, invTotal, MEDAWA, LOGO_URL, BANK_OPTIONS } from "../utils";

interface InvoicesProps {
  invoices: Invoice[];
  customers: Customer[];
  inventory: InventoryItem[];
  onAddInvoice: (invoice: Omit<Invoice, "id">) => void;
  onDeleteInvoice: (id: string) => void;
  onUpdateInvoiceStatus: (id: string, status: any) => void;
  onSelectInvoiceForReceipt: (invoice: Invoice) => void;
  onAddCustomer: (customer: Omit<Customer, "id">) => Promise<Customer | null>;
  initialCustId?: string | null;
  onClearCustPreset?: () => void;
  isAdmin: boolean;
}

export default function Invoices({
  invoices,
  customers,
  inventory,
  onAddInvoice,
  onDeleteInvoice,
  onUpdateInvoiceStatus,
  onSelectInvoiceForReceipt,
  onAddCustomer,
  initialCustId,
  onClearCustPreset,
  isAdmin,
}: InvoicesProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  // Invoice creation form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showInlineCust, setShowInlineCust] = useState(false);
  const [inlineName, setInlineName] = useState("");
  const [inlineEmail, setInlineEmail] = useState("");
  const [inlinePhone, setInlinePhone] = useState("");
  const [inlineCity, setInlineCity] = useState("");
  const [inlineAddr, setInlineAddr] = useState("");
  const [inlineRegistering, setInlineRegistering] = useState(false);

  const [custId, setCustId] = useState("");
  const [addr, setAddr] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [terms, setTerms] = useState("30");
  const [due, setDue] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split("T")[0];
  });
  const [po, setPo] = useState("");
  const [notes, setNotes] = useState("");
  const [invoiceType, setInvoiceType] = useState<'General Invoice' | 'Proforma Invoice'>('General Invoice');
  const [bankDetails, setBankDetails] = useState('');
  const [selectedBankId, setSelectedBankId] = useState('none');
  const [items, setItems] = useState<{ invId: string; name: string; qty: number; price: number }[]>([
    { invId: "", name: "", qty: 1, price: 0 },
  ]);

  // Invoice view / Print states
  const [selectedInvoiceForPrint, setSelectedInvoiceForPrint] = useState<Invoice | null>(null);

  // Status adjustment states
  const [statusModalInvoice, setStatusModalInvoice] = useState<Invoice | null>(null);
  const [updatedStatus, setStatusModalState] = useState<any>("pending");

  // Pre-load customer when navigated from CRM Directory
  React.useEffect(() => {
    if (initialCustId) {
      handleCustomerChange(initialCustId);
      setIsModalOpen(true);
      if (onClearCustPreset) {
        onClearCustPreset();
      }
    }
  }, [initialCustId]);

  // Calculations for metrics
  const outstandingSum = invoices
    .filter((i) => i.status === "pending" || i.status === "overdue")
    .reduce((s, i) => s + invTotal(i.items), 0);

  const pendingCount = invoices.filter((i) => i.status === "pending").length;
  const overdueCount = invoices.filter((i) => i.status === "overdue").length;
  const paidCount = invoices.filter((i) => i.status === "paid").length;

  const handleTermsChange = (t: string) => {
    setTerms(t);
    if (!date || t === "custom") return;
    const days = parseInt(t);
    const d = new Date(date);
    d.setDate(d.getDate() + (isNaN(days) ? 0 : days));
    setDue(d.toISOString().split("T")[0]);
  };

  const handleDateChange = (dStr: string) => {
    setDate(dStr);
    if (terms === "custom") return;
    const days = parseInt(terms);
    const d = new Date(dStr);
    d.setDate(d.getDate() + (isNaN(days) ? 30 : days));
    setDue(d.toISOString().split("T")[0]);
  };

  const handleCustomerChange = (cId: string) => {
    setCustId(cId);
    const matched = customers.find((c) => c.id === cId);
    setAddr(matched?.addr || "");
    
    // Auto-set payment terms & due date if customer has credit profile
    if (matched && matched.creditApproved && matched.creditTerms) {
      let termDays = "30";
      if (matched.creditTerms === "Net 7") termDays = "7";
      else if (matched.creditTerms === "Net 15") termDays = "15";
      else if (matched.creditTerms === "Net 30") termDays = "30";
      else if (matched.creditTerms === "Net 60") termDays = "60";
      else if (matched.creditTerms === "COD") termDays = "0";

      setTerms(termDays);
      const days = parseInt(termDays);
      const d = new Date(date);
      d.setDate(d.getDate() + (isNaN(days) ? 30 : days));
      setDue(d.toISOString().split("T")[0]);
    }
  };

  const handleItemProductChange = (index: number, val: string) => {
    const matched = inventory.find((it) => it.id === val);
    const newItems = [...items];
    newItems[index].invId = val;
    newItems[index].name = matched?.name || "";
    newItems[index].price = matched?.price || 0;
    setItems(newItems);
  };

  const updateItemQty = (index: number, val: number) => {
    const newItems = [...items];
    newItems[index].qty = isNaN(val) || val < 1 ? 1 : val;
    setItems(newItems);
  };

  const updateItemPrice = (index: number, val: number) => {
    const newItems = [...items];
    newItems[index].price = isNaN(val) || val < 0 ? 0 : val;
    setItems(newItems);
  };

  const removeRow = (index: number) => {
    if (items.length === 1) return;
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleInvoiceCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custId) return;
    const activeLines = items.filter((it) => it.invId);
    if (activeLines.length === 0) {
      alert("Please add at least one stock item to this invoice.");
      return;
    }

    const customerObj = customers.find((c) => c.id === custId);
    const termsLabel = { "0": "Due on Receipt", "14": "Net 14", "30": "Net 30", "60": "Net 60", custom: "Custom" }[terms] || "Net 30";

    onAddInvoice({
      custId,
      customer: customerObj?.name || "",
      addr,
      date,
      due,
      status: "pending",
      terms: termsLabel,
      po,
      items: activeLines,
      notes,
      invoiceType,
      bankDetails,
    });

    setIsModalOpen(false);
    setCustId("");
    setAddr("");
    setDate(new Date().toISOString().split("T")[0]);
    setTerms("30");
    setPo("");
    setNotes("");
    setInvoiceType("General Invoice");
    setBankDetails("");
    setSelectedBankId("none");
    setItems([{ invId: "", name: "", qty: 1, price: 0 }]);
  };

  const handleApplyInvoiceStatus = () => {
    if (statusModalInvoice) {
      onUpdateInvoiceStatus(statusModalInvoice.id, updatedStatus);
      setStatusModalInvoice(null);
    }
  };

  const totalCalculated = items.reduce((s, row) => s + (row.qty || 0) * (row.price || 0), 0);

  // Filters application
  const filteredInvoices = invoices.filter((i) => {
    const matchesTab = activeTab === "all" || i.status === activeTab;
    const matchesSearch = [i.id, i.customer, i.po]
      .filter(Boolean)
      .some((prop) => prop!.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  const getBadgeClass = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-emerald-50 text-emerald-700 border-emerald-250 font-bold";
      case "pending":
        return "bg-amber-50 text-amber-700 border-amber-250 font-bold animate-pulse-short";
      case "overdue":
        return "bg-rose-50 text-rose-700 border-rose-250 font-bold";
      case "cancelled":
        return "bg-slate-100 text-slate-500 border-slate-200 font-bold";
      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };

  const triggerDirectPrint = () => {
    const printContent = document.getElementById("selected-invoice-view")?.innerHTML;
    if (!printContent) return;

    const win = window.open("", "_blank", "width=850,height=960");
    if (!win) {
      alert("Please allow popups to export printable forms.");
      return;
    }

    win.document.write(`
      <html>
        <head>
          <title>MedAwa ERP — Invoice Export</title>
          <style>
            body { font-family: 'Segoe UI', system-ui, sans-serif; font-size: 13px; color: #1e293b; padding: 40px; background: #fff; }
            h2 { font-size: 20px; font-weight: 800; color: #1a7a4a; }
            p { font-size: 11px; color: #64748b; margin-top: 4px; }
            .header-bar { border-bottom: 3px solid #1a7a4a; padding-bottom: 14px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
            .badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
            .b-paid { background: #dcfce7; color: #15803d; }
            .b-pending { background: #fef9c3; color: #92400e; }
            .b-overdue { background: #fee2e2; color: #991b1b; }
            .b-cancelled { background: #f1f5f9; color: #64748b; }
            .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
            .billing-card { background: #f8fafc; padding: 14px; border-radius: 8px; border: 1px solid #e2e8f0; }
            .section-lbl { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: .06em; margin-bottom: 6px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th { background: #1a7a4a; color: #fff; padding: 9px 12px; font-size: 12px; text-transform: uppercase; font-weight: 700; }
            td { padding: 9px 12px; border-bottom: 1px solid #e2e8f0; }
            td.amount { text-align: right; font-variant-numeric: tabular-nums; }
            tr.grand-total { background: #f0fdf4; border-top: 2px solid #1a7a4a; font-weight: 800; font-size: 14px; }
            tr.grand-total td { padding: 12px; font-size: 15px; color: #1a7a4a; }
            .warning-msg { background: #fef9c3; border: 1px solid #fde68a; border-radius: 8px; padding: 12px 14px; margin-bottom: 16px; color: #92400e; }
            .warning-msg h4 { font-weight: 700; margin-bottom: 3px; }
            .footer-info { font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 12px; margin-top: 30px; }
            img { max-height: 54px; width: auto; }
          </style>
        </head>
        <body>
          ${printContent}
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            }
          </scrip` + `t>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-4">
      {/* KPI metrics row */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Outstanding Billing (USD)
          </span>
          <span className="text-xl md:text-2xl font-black text-rose-600 tracking-tight leading-none block mt-1">
            {fmt(outstandingSum)}
          </span>
          <span className="text-[9px] text-slate-400 font-bold block mt-1.5">
            cumulative unpaid invoices
          </span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Awaiting Payments
          </span>
          <span className="text-xl md:text-2xl font-black text-amber-600 tracking-tight leading-none block mt-1 anim-shv">
            {pendingCount}
          </span>
          <span className="text-[9px] text-slate-400 font-bold block mt-1.5">
            awaiting receipts trigger
          </span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Late Overdue accounts
          </span>
          <span className="text-xl md:text-2xl font-black text-red-700 tracking-tight leading-none block mt-1">
            {overdueCount}
          </span>
          <span className="text-[9px] text-slate-400 font-bold block mt-1.5">
            past set timeline terms
          </span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Paid-In Full Invoices
          </span>
          <span className="text-xl md:text-2xl font-black text-emerald-600 tracking-tight leading-none block mt-1">
            {paidCount}
          </span>
          <span className="text-[9px] text-slate-400 font-bold block mt-1.5">
            receipted and registered
          </span>
        </div>
      </div>

      {/* Advice Strip */}
      <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-3 text-xs leading-relaxed flex items-start gap-2.5">
        <Info size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
        <span>
          <b>Accounting Fact:</b> <i>Invoices</i> represent billing requests sent to customers. They do NOT update cash-inflow records on the reports or ledger pages. To record an invoice payment as officially received, issue a corresponding <b>Receipt</b>.
        </span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl overflow-x-auto">
        {["all", "pending", "overdue", "paid", "cancelled"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
              activeTab === tab
                ? "bg-white text-slate-800 shadow"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Table grid */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="flex-1 max-w-sm relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search billing records..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 border border-slate-200 bg-white rounded-xl text-slate-800 text-xs focus:outline-none focus:border-emerald-600 transition"
            />
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-[#1a7a4a] text-white hover:bg-[#115332] px-4 py-2 rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Plus size={15} /> Raise Invoice
          </button>
        </div>

        {/* Desktop Directory Table */}
        <div className="hidden md:block overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                <th className="py-2.5 px-4">Invoice #</th>
                <th className="py-2.5 px-4">Customer</th>
                <th className="py-2.5 px-4">Issue Date</th>
                <th className="py-2.5 px-4">Due Date</th>
                <th className="py-2.5 px-4">PO #</th>
                <th className="py-2.5 px-4 text-right">Sum total</th>
                <th className="py-2.5 px-4 text-center">Status</th>
                <th className="py-2.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-4 font-bold text-sky-600">
                    <div className="flex items-center gap-1.5">
                      <span>{inv.id}</span>
                      {inv.invoiceType === "Proforma Invoice" ? (
                        <span className="px-1.5 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded text-[9px] font-bold">PROFORMA</span>
                      ) : (
                        <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[9px] font-bold">GENERAL</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-800">{inv.customer}</td>
                  <td className="py-3 px-4 text-slate-400 font-medium">{fmtD(inv.date)}</td>
                  <td className={`py-3 px-4 font-semibold ${inv.status === "overdue" ? "text-red-600 font-bold" : "text-slate-500"}`}>
                    {fmtD(inv.due)}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-500">{inv.po || "—"}</td>
                  <td className="py-3 px-4 font-extrabold text-right text-slate-900">
                    {fmt(invTotal(inv.items))}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold border ${getBadgeClass(inv.status)}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => setSelectedInvoiceForPrint(inv)}
                        className="p-1 text-slate-600 hover:text-emerald-700 hover:bg-slate-50 rounded border border-transparent hover:border-slate-200 transition cursor-pointer"
                        title="Display Printable Invoice Form"
                      >
                        <Printer size={13} />
                      </button>
                      {inv.status !== "paid" && inv.status !== "cancelled" && (
                        <button
                          onClick={() => onSelectInvoiceForReceipt(inv)}
                          className="p-1 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 rounded border border-transparent hover:border-emerald-200 transition cursor-pointer"
                          title="Generate payment Receipt"
                        >
                          <Receipt size={13} />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setStatusModalInvoice(inv);
                          setStatusModalState(inv.status);
                        }}
                        className="p-1 text-sky-600 hover:text-sky-800 hover:bg-sky-50 rounded border border-transparent hover:border-sky-200 transition cursor-pointer"
                        title="Modify status billing parameter"
                      >
                        ✏
                      </button>
                      <button
                        onClick={() => onDeleteInvoice(inv.id)}
                        disabled={!isAdmin}
                        className={`text-red-500 hover:text-red-700 p-1 rounded hover:bg-rose-50 transition cursor-pointer inline-flex items-center justify-center ${
                          !isAdmin && "opacity-0 pointer-events-none"
                        }`}
                        title="Delete invoice (Admin Only)"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-xs text-slate-400 italic">
                    No matching invoices issued.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile View */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredInvoices.map((inv) => (
            <div key={inv.id} className="p-4 space-y-3">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-[#1a7a4a] text-xs">{inv.id}</span>
                  {inv.invoiceType === "Proforma Invoice" ? (
                    <span className="px-1.5 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded text-[9px] font-bold">PROFORMA</span>
                  ) : (
                    <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[9px] font-bold">GENERAL</span>
                  )}
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${getBadgeClass(inv.status)}`}>
                  {inv.status}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Client name</span>
                  <span className="font-semibold text-slate-700">{inv.customer}</span>
                </div>
                <div className="flex flex-col text-right">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Sum billed</span>
                  <span className="font-bold text-slate-800">{fmt(invTotal(inv.items))}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Due date</span>
                  <span className={`font-semibold ${inv.status === "overdue" ? "text-red-600 font-extrabold" : "text-slate-500"}`}>
                    {fmtD(inv.due)}
                  </span>
                </div>
                <div className="flex flex-col text-right">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">PO reference</span>
                  <span className="font-medium text-slate-500">{inv.po || "—"}</span>
                </div>
              </div>

              {/* Mobile Actions block */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedInvoiceForPrint(inv)}
                    className="text-xs font-bold text-slate-600 hover:text-emerald-700 px-2 py-1 bg-slate-50 border border-slate-200 rounded flex items-center gap-1 cursor-pointer"
                  >
                    <Printer size={12} /> Print
                  </button>
                  {inv.status !== "paid" && inv.status !== "cancelled" && (
                    <button
                      onClick={() => onSelectInvoiceForReceipt(inv)}
                      className="text-xs font-bold text-[#1a7a4a] hover:text-[#115332] px-2 py-1 bg-emerald-50 border border-emerald-100 rounded flex items-center gap-1 cursor-pointer"
                    >
                      <Receipt size={12} /> Receipt
                    </button>
                  )}
                </div>

                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      setStatusModalInvoice(inv);
                      setStatusModalState(inv.status);
                    }}
                    className="p-1 bg-slate-50 border border-slate-200 rounded text-slate-600 cursor-pointer"
                  >
                    ✏
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => onDeleteInvoice(inv.id)}
                      className="p-1 bg-rose-50 border border-rose-100 rounded text-red-500 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Invoice status update custom dialogue */}
      {statusModalInvoice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm border border-slate-200 overflow-hidden shadow-2xl p-5">
            <h3 className="font-black text-sm text-slate-800 mb-3 uppercase tracking-wider border-b pb-2">
              Adjust Billing Status
            </h3>
            <div className="bg-amber-50 rounded-xl p-3 border border-amber-100 text-[11px] text-amber-800 leading-relaxed mb-4 flex gap-2">
              <Info size={16} className="text-amber-600 flex-shrink-0" />
              <span>
                Note: Updating an invoice here only coordinates payment expectations. To report exact cash as cleared, trigger a <b>Receipt</b>.
              </span>
            </div>
            <div className="space-y-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                  Billing Parameter
                </label>
                <select
                  value={updatedStatus}
                  onChange={(e) => setStatusModalState(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none"
                >
                  <option value="pending">Pending — awaiting payment</option>
                  <option value="overdue">Overdue — past due limits</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="paid">Paid (automatically synchronized by receipting)</option>
                </select>
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStatusModalInvoice(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyInvoiceStatus}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#1a7a4a] hover:bg-[#115332] rounded-xl shadow transition cursor-pointer"
                >
                  Update Status
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Raising Invoice Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden border border-slate-200 animate-in slide-in-from-bottom duration-200">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                <FileText size={16} className="text-[#1a7a4a]" />
                <span>Issue Formal Invoice (Commercial Billing)</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-7 h-7 border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleInvoiceCreateSubmit}>
              <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                        Customer Profile *
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowInlineCust(!showInlineCust)}
                        className="text-[10px] font-black uppercase text-emerald-600 hover:text-emerald-800 cursor-pointer"
                      >
                        {showInlineCust ? "← Use Existing Profile" : "+ Register Customer"}
                      </button>
                    </div>

                    {!showInlineCust ? (
                      <select
                        required={!showInlineCust}
                        value={custId}
                        onChange={(e) => handleCustomerChange(e.target.value)}
                        className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none"
                      >
                        <option value="">— Select customer profile —</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.phone ? `(${c.phone})` : ""}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="mt-1 p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-100 space-y-3">
                        <span className="text-[10px] font-black text-emerald-800 uppercase tracking-wider block">
                          Instant CRM Registration
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            placeholder="Full Customer Name *"
                            value={inlineName}
                            onChange={(e) => setInlineName(e.target.value)}
                            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800 text-xs focus:outline-none focus:border-emerald-600"
                          />
                          <input
                            type="email"
                            placeholder="Email Address"
                            value={inlineEmail}
                            onChange={(e) => setInlineEmail(e.target.value)}
                            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800 text-xs focus:outline-none focus:border-emerald-600"
                          />
                          <input
                            type="text"
                            placeholder="Phone Number"
                            value={inlinePhone}
                            onChange={(e) => setInlinePhone(e.target.value)}
                            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800 text-xs focus:outline-none focus:border-emerald-600"
                          />
                          <input
                            type="text"
                            placeholder="City/Region"
                            value={inlineCity}
                            onChange={(e) => setInlineCity(e.target.value)}
                            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800 text-xs focus:outline-none focus:border-emerald-600"
                          />
                          <input
                            type="text"
                            placeholder="Physical Street Address"
                            value={inlineAddr}
                            onChange={(e) => {
                              setInlineAddr(e.target.value);
                              setAddr(e.target.value);
                            }}
                            className="sm:col-span-2 px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800 text-xs focus:outline-none focus:border-emerald-600"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={inlineRegistering}
                          onClick={async () => {
                            if (!inlineName.trim()) {
                              alert("Name is required");
                              return;
                            }
                            setInlineRegistering(true);
                            try {
                              const fresh = await onAddCustomer({
                                name: inlineName,
                                email: inlineEmail,
                                phone: inlinePhone,
                                city: inlineCity,
                                addr: inlineAddr,
                              });
                              if (fresh) {
                                setCustId(fresh.id);
                                setAddr(fresh.addr || "");
                                setShowInlineCust(false);
                                setInlineName("");
                                setInlineEmail("");
                                setInlinePhone("");
                                setInlineCity("");
                                setInlineAddr("");
                              }
                            } catch (e) {
                              alert("Failed to add customer");
                            } finally {
                              setInlineRegistering(false);
                            }
                          }}
                          className="w-full bg-[#1a7a4a] hover:bg-[#115332] text-white py-1.5 rounded-lg text-xs font-black shadow transition cursor-pointer disabled:opacity-50"
                        >
                          {inlineRegistering ? "Saving Profile..." : "Register & Auto-Select CRM Profile"}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* CREDIT CONTROL ASSURANCE ANALYSIS */}
                  {(() => {
                    const matchedCustomer = customers.find((c) => c.id === custId);
                    if (!matchedCustomer || !matchedCustomer.creditApproved) return null;
                    
                    const outstandingBalance = invoices
                      .filter((i) => i.custId === custId && i.status !== "paid")
                      .reduce((s, i) => s + invTotal(i.items), 0);
                    
                    const activeLines = items.filter((it) => it.invId);
                    const currentInvoiceTotal = activeLines.reduce((s, it) => s + it.qty * it.price, 0);
                    const projectedTotalBalance = outstandingBalance + currentInvoiceTotal;
                    const creditLimitVal = matchedCustomer.creditLimit || 0;
                    const limitExceeded = projectedTotalBalance > creditLimitVal;

                    return (
                      <div className="sm:col-span-2 p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 animate-in fade-in duration-200">
                        <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                          <span className="text-[10px] font-black uppercase text-emerald-805 text-emerald-800 tracking-wide flex items-center gap-1">
                            <Check size={13} className="text-[#1a7a4a]" /> Client Credit Ledger (AR)
                          </span>
                          <span className="text-[9px] font-bold text-slate-400">
                            Approved Terms: {matchedCustomer.creditTerms || "Net 30"}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2.5 text-center text-[10px]">
                          <div className="bg-white p-2 rounded-lg border border-slate-150">
                            <span className="text-slate-400 block font-medium">Outstanding Bal</span>
                            <span className="text-slate-700 font-extrabold">{fmt(outstandingBalance)}</span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-slate-150">
                            <span className="text-slate-400 block font-medium">Credit Limit</span>
                            <span className="text-slate-700 font-extrabold">{fmt(creditLimitVal)}</span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-slate-150">
                            <span className="text-slate-400 block font-medium">Remaining Credit</span>
                            <span className={`font-extrabold ${creditLimitVal - outstandingBalance < 0 ? "text-rose-600" : "text-[#1a7a4a]"}`}>
                              {fmt(Math.max(0, creditLimitVal - outstandingBalance))}
                            </span>
                          </div>
                        </div>
                        {currentInvoiceTotal > 0 && (
                          <div className="flex justify-between text-[10px] font-bold text-slate-500 pt-1">
                            <span>This Invoice Total: {fmt(currentInvoiceTotal)}</span>
                            <span>Projected Balance: {fmt(projectedTotalBalance)}</span>
                          </div>
                        )}
                        {limitExceeded && (
                          <div className="p-2.5 bg-rose-50 border border-rose-150 rounded-lg text-[10px] text-rose-800 font-black leading-tight flex items-start gap-1.5 mt-2 animate-bounce">
                            <span>⚠️ CREDIT EXCEEDED: Raising this invoice will put their projected AR balance ({fmt(projectedTotalBalance)}) above their set credit limit of {fmt(creditLimitVal)} by {fmt(projectedTotalBalance - creditLimitVal)}. Please review before finalizing.</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Customer billing address
                    </label>
                    <input
                      type="text"
                      value={addr}
                      onChange={(e) => setAddr(e.target.value)}
                      placeholder="Auto-filled or edit manually..."
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Issue Date
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => handleDateChange(e.target.value)}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Payment Terms
                    </label>
                    <select
                      value={terms}
                      onChange={(e) => handleTermsChange(e.target.value)}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none"
                    >
                      <option value="14">Net 14 — due in 14 days</option>
                      <option value="30">Net 30 — due in 30 days</option>
                      <option value="60">Net 60 — due in 60 days</option>
                      <option value="0">Due on receipt</option>
                      <option value="custom">Custom due date</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Due Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={due}
                      onChange={(e) => setDue(e.target.value)}
                      disabled={terms !== "custom"}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none disabled:opacity-50"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Purchase Order # (Optional)
                    </label>
                    <input
                      type="text"
                      value={po}
                      onChange={(e) => setPo(e.target.value)}
                      placeholder="e.g. PO-2026-003"
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  {/* Dynamic Items Adder */}
                  <div className="sm:col-span-2 pt-2 border-t border-slate-100 space-y-2">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                      Raise Item Lines (Select Catalog Stock Models)
                    </span>
                    <div className="space-y-2">
                      {items.map((row, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <select
                            value={row.invId}
                            onChange={(e) => handleItemProductChange(idx, e.target.value)}
                            className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none"
                          >
                            <option value="">— Select item —</option>
                            {inventory
                              .filter((it) => it.stock > 0)
                              .map((it) => (
                                <option key={it.id} value={it.id}>
                                  {it.name} — ({it.cat}) [{it.stock} available]
                                </option>
                              ))}
                          </select>
                          <input
                            type="number"
                            min="1"
                            value={row.qty}
                            onChange={(e) => updateItemQty(idx, parseInt(e.target.value))}
                            placeholder="Qty"
                            className="w-16 px-1.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs text-center focus:outline-none"
                          />
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={row.price || ""}
                            onChange={(e) => updateItemPrice(idx, parseFloat(e.target.value))}
                            placeholder="Price"
                            className="w-20 px-1.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs text-right focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => removeRow(idx)}
                            className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center hover:bg-rose-100 transition cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setItems([...items, { invId: "", name: "", qty: 1, price: 0 }])}
                      className="text-[#1a7a4a] hover:text-[#115332] font-extrabold text-[11px] flex items-center gap-0.5 cursor-pointer pt-1"
                    >
                      + Add line item row
                    </button>
                  </div>

                  {/* Calculations summary */}
                  <div className="sm:col-span-2 pt-2 border-t border-slate-100 flex items-center justify-between text-right">
                    <span className="text-xs font-bold text-slate-400">INVOICE BALANCE SUM:</span>
                    <span className="text-lg font-black text-[#1a7a4a]">{fmt(totalCalculated)}</span>
                  </div>

                  <div className="flex flex-col gap-1 sm:col-span-2 p-3.5 bg-amber-50/50 border border-amber-200/60 rounded-xl">
                    <label className="text-[10px] font-extrabold text-amber-900 uppercase tracking-wider">
                      Invoice Type *
                    </label>
                    <div className="flex flex-wrap gap-4 pt-1">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800">
                        <input
                          type="radio"
                          name="invoiceType"
                          value="General Invoice"
                          checked={invoiceType === "General Invoice"}
                          onChange={() => setInvoiceType("General Invoice")}
                          className="text-[#1a7a4a] focus:ring-[#1a7a4a]"
                        />
                        <span>General Invoice (Deducts Inventory)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800">
                        <input
                          type="radio"
                          name="invoiceType"
                          value="Proforma Invoice"
                          checked={invoiceType === "Proforma Invoice"}
                          onChange={() => setInvoiceType("Proforma Invoice")}
                          className="text-[#1a7a4a] focus:ring-[#1a7a4a]"
                        />
                        <span>Proforma Invoice (Does NOT affect inventory)</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wider">
                      Select Banking Details (For Printable Document)
                    </label>
                    <select
                      value={selectedBankId}
                      onChange={(e) => {
                        const bId = e.target.value;
                        setSelectedBankId(bId);
                        const matched = BANK_OPTIONS.find((b) => b.id === bId);
                        if (matched && bId !== "none") {
                          setBankDetails(matched.details);
                          if (!notes) {
                            setNotes(matched.details);
                          } else if (!notes.includes(matched.details)) {
                            setNotes(`${notes}\n\n${matched.details}`.trim());
                          }
                        } else {
                          setBankDetails("");
                        }
                      }}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white font-medium"
                    >
                      {BANK_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Internal Invoice Notes &amp; Payment Details
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Please wire corresponding balance due directly into MedAwa commercial bank accounts..."
                      rows={2}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white resize-none"
                    />
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex gap-2 flex-row-reverse">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#1a7a4a] hover:bg-[#115332] rounded-xl shadow transition cursor-pointer"
                >
                  Issue Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable template overlay preview */}
      {selectedInvoiceForPrint && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl border border-slate-200 overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-in zoom-in duration-200">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h4 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <Printer size={14} /> Printable Invoice Preview
              </h4>
              <button
                onClick={() => setSelectedInvoiceForPrint(null)}
                className="w-7 h-7 border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 sm:p-8" id="selected-invoice-view">
              {/* printable content */}
              <div style={{ fontFamily: "'Segoe UI', system-ui, sans-serif", fontSize: "12px" }}>
                <div className="header-bar">
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
                    <img
                      src={LOGO_URL}
                      alt="Brand Logo"
                      style={{ maxHeight: "64px", width: "auto" }}
                      className="object-contain"
                    />
                    <div>
                      <h2 style={{ margin: 0, fontWeight: 800, color: "#1a7a4a", fontSize: "16px" }}>
                        {MEDAWA.name}
                      </h2>
                      <p style={{ margin: "2px 0 0", fontSize: "10px", color: "#64748b" }}>
                        {MEDAWA.tagline}
                      </p>
                      <p style={{ margin: "1px 0 0", fontSize: "9px", color: "#94a3b8" }}>
                        {MEDAWA.address}
                      </p>
                      <p style={{ margin: 0, fontSize: "9px", color: "#94a3b8" }}>
                        📞 {MEDAWA.tel} | 📱 {MEDAWA.mobile} | ✉️ {MEDAWA.email}
                      </p>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: "22px", fontWeight: 800, trackingWidth: "-1px" }}>
                      {selectedInvoiceForPrint.invoiceType === "Proforma Invoice" ? "PROFORMA INVOICE" : "INVOICE"}
                    </span>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#1a7a4a", marginTop: "2px" }}>
                      {selectedInvoiceForPrint.id}
                    </div>
                    {selectedInvoiceForPrint.po && (
                      <div style={{ fontSize: "10px", color: "#64748b", marginTop: "1px" }}>
                        PO Ref: {selectedInvoiceForPrint.po}
                      </div>
                    )}
                    <div style={{ marginTop: "6px" }}>
                      <span
                        className={`badge ${
                          selectedInvoiceForPrint.status === "paid"
                            ? "b-paid"
                            : selectedInvoiceForPrint.status === "overdue"
                            ? "b-overdue"
                            : selectedInvoiceForPrint.status === "cancelled"
                            ? "b-cancelled"
                            : "b-pending"
                        }`}
                      >
                        {selectedInvoiceForPrint.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="details-grid">
                  <div className="billing-card">
                    <div className="section-lbl">Client Invoiced</div>
                    <div style={{ fontSize: "14px", fontWeight: 700 }}>
                      {selectedInvoiceForPrint.customer}
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                      {selectedInvoiceForPrint.addr}
                    </div>
                  </div>
                  <div className="billing-card">
                    <table style={{ width: "100%", margin: 0, padding: 0 }}>
                      <tbody style={{ border: "none" }}>
                        <tr>
                          <td style={{ padding: "2px 0", fontSize: "11px", color: "#64748b", border: "none" }}>
                            Invoice Date:
                          </td>
                          <td
                            style={{
                              padding: "2px 0",
                              fontSize: "11px",
                              fontWeight: 700,
                              border: "none",
                              textAlign: "right",
                            }}
                          >
                            {fmtD(selectedInvoiceForPrint.date)}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: "2px 0", fontSize: "11px", color: "#64748b", border: "none" }}>
                            Terms Label:
                          </td>
                          <td
                            style={{
                              padding: "2px 0",
                              fontSize: "11px",
                              fontWeight: 700,
                              border: "none",
                              textAlign: "right",
                            }}
                          >
                            {selectedInvoiceForPrint.terms}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: "2px 0", fontSize: "11px", color: "#64748b", border: "none" }}>
                            Due Date:
                          </td>
                          <td
                            style={{
                              padding: "2px 0",
                              fontSize: "11px",
                              fontWeight: 700,
                              border: "none",
                              textAlign: "right",
                            }}
                          >
                            {fmtD(selectedInvoiceForPrint.due)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <table style={{ width: "100%", margin: "14px 0" }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left" }}>Service / Description</th>
                      <th style={{ width: "10%", textAlign: "center" }}>Qty</th>
                      <th style={{ width: "20%", textAlign: "right" }}>Unit Price</th>
                      <th style={{ width: "22%", textAlign: "right" }}>Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedInvoiceForPrint.items.map((it, idx) => (
                      <tr key={idx}>
                        <td>{it.name}</td>
                        <td style={{ textAlign: "center" }}>{it.qty}</td>
                        <td style={{ textAlign: "right" }}>{fmt(it.price)}</td>
                        <td style={{ textAlign: "right", fontWeight: 700 }}>{fmt(it.qty * it.price)}</td>
                      </tr>
                    ))}
                    <tr className="grand-total">
                      <td colSpan={3} style={{ borderBottom: "none" }}>
                        BALANCE DUE (USD)
                      </td>
                      <td style={{ textAlign: "right", borderBottom: "none" }}>
                        {fmt(invTotal(selectedInvoiceForPrint.items))}
                      </td>
                    </tr>
                  </tbody>
                </table>

                {selectedInvoiceForPrint.bankDetails && (
                  <div
                    style={{
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      borderLeft: "4px solid #1a7a4a",
                      padding: "12px 16px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      color: "#166534",
                      marginBottom: "16px",
                      lineHeight: "1.5",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    <strong style={{ fontSize: "12px", display: "block", marginBottom: "4px" }}>💳 BANKING DETAILS &amp; PAYMENT INSTRUCTIONS:</strong>
                    {selectedInvoiceForPrint.bankDetails}
                  </div>
                )}

                {selectedInvoiceForPrint.notes && (
                  <div
                    style={{
                      background: "#f8fafc",
                      borderLeft: "3px solid #1a7a4a",
                      padding: "10px 14px",
                      borderRadius: "0 6px 6px 0",
                      fontSize: "11px",
                      color: "#374151",
                      marginBottom: "16px",
                      lineHeight: "1.4",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    <strong>Payment Directions / Operational Terms:</strong>
                    <br />
                    {selectedInvoiceForPrint.notes}
                  </div>
                )}

                {/* Not a receipt warnings */}
                <div className="warning-msg">
                  <h4>⚠️ IMPORTANT BILLING ADVICE — NOT A TRANSACTION RECEIPT</h4>
                  <p style={{ margin: 0, fontSize: "10px", lineHeight: "1.3", opacity: "0.85" }}>
                    This document identifies financial payment requirements only. Exact transaction clearance has
                    <b> not yet been finalized</b>. An official payment receipt is issued upon receiving credit.
                    Please resolve balance sums by <b>{fmtD(selectedInvoiceForPrint.due)}</b>.
                  </p>
                </div>

                <div className="footer-info">
                  Generated by MedAwa operations module · {selectedInvoiceForPrint.id} · Confidential
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex gap-2 flex-row-reverse">
              <button
                onClick={triggerDirectPrint}
                className="px-5 py-2 text-xs font-bold text-white bg-[#1a7a4a] hover:bg-[#115332] rounded-xl shadow flex items-center gap-1 transition cursor-pointer"
              >
                <Printer size={13} /> Run Printer / Export PDF
              </button>
              <button
                onClick={() => setSelectedInvoiceForPrint(null)}
                className="px-4 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
