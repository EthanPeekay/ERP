import React, { useState } from "react";
import { Receipt, Search, Plus, Trash2, Printer, Check, Info, AlertTriangle, FileSpreadsheet, FileText } from "lucide-react";
import { Invoice, Receipt as ReceiptType, Customer, InventoryItem } from "../types";
import { fmt, fmtD, invTotal, MEDAWA, LOGO_URL, BANK_OPTIONS } from "../utils";

interface ReceiptsProps {
  receipts: ReceiptType[];
  invoices: Invoice[];
  customers: Customer[];
  inventory: InventoryItem[];
  onAddReceipt: (receipt: Omit<ReceiptType, "id">) => void;
  onDeleteReceipt: (id: string, label: string) => void;
  selectedInvoicePreset: Invoice | null;
  onClearInvoicePreset: () => void;
  onAddCustomer: (customer: Omit<Customer, "id">) => Promise<Customer | null>;
  initialCustId?: string | null;
  onClearCustPreset?: () => void;
  isAdmin: boolean;
}

export default function Receipts({
  receipts,
  invoices,
  customers,
  inventory,
  onAddReceipt,
  onDeleteReceipt,
  selectedInvoicePreset,
  onClearInvoicePreset,
  onAddCustomer,
  initialCustId,
  onClearCustPreset,
  isAdmin,
}: ReceiptsProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isInvoicePickerOpen, setIsInvoicePickerOpen] = useState(false);

  // Inline Customer Creation
  const [showInlineCust, setShowInlineCust] = useState(false);
  const [inlineName, setInlineName] = useState("");
  const [inlineEmail, setInlineEmail] = useState("");
  const [inlinePhone, setInlinePhone] = useState("");
  const [inlineCity, setInlineCity] = useState("");
  const [inlineAddr, setInlineAddr] = useState("");
  const [inlineRegistering, setInlineRegistering] = useState(false);

  // Form states
  const [custId, setCustId] = useState("");
  const [addr, setAddr] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [method, setMethod] = useState("");
  const [invRef, setInvRef] = useState("");
  const [notes, setNotes] = useState("");
  const [bankDetails, setBankDetails] = useState('');
  const [selectedBankId, setSelectedBankId] = useState('none');
  const [items, setItems] = useState<{ invId: string; name: string; qty: number; price: number }[]>([
    { invId: "", name: "", qty: 1, price: 0 },
  ]);

  // Selected receipt for printing representation
  const [printedReceipt, setPrintedReceipt] = useState<ReceiptType | null>(null);

  // React to preset invoice from parent
  React.useEffect(() => {
    if (selectedInvoicePreset) {
      prefillFromInvoice(selectedInvoicePreset);
      onClearInvoicePreset(); // Clear immediately so it does not trigger loop
    }
  }, [selectedInvoicePreset]);

  // React to preset customer from CRM directory
  React.useEffect(() => {
    if (initialCustId) {
      handleCustomerChange(initialCustId);
      setIsModalOpen(true);
      if (onClearCustPreset) {
        onClearCustPreset();
      }
    }
  }, [initialCustId]);

  // Metrics calculations
  const totalReceived = receipts.reduce((s, r) => s + r.total, 0);
  const todayStr = new Date().toISOString().split("T")[0];
  const totalToday = receipts.filter((r) => r.date === todayStr).reduce((s, r) => s + r.total, 0);
  const currentMonthPrefix = todayStr.slice(0, 7);
  const totalThisMonth = receipts.filter((r) => r.date.startsWith(currentMonthPrefix)).reduce((s, r) => s + r.total, 0);

  const prefillFromInvoice = (inv: Invoice) => {
    setCustId(inv.custId);
    setAddr(inv.addr || "");
    setDate(new Date().toISOString().split("T")[0]);
    setMethod(inv.payMethod || "");
    setInvRef(inv.id);
    setNotes(`Payment settlement for Invoice ${inv.id}`);
    
    // Copy item selections
    const copy = inv.items.map((it) => ({
      invId: it.invId,
      name: it.name,
      qty: it.qty,
      price: it.price,
    }));
    setItems(copy);
    setIsModalOpen(true);
  };

  const handleCustomerChange = (cId: string) => {
    setCustId(cId);
    const matched = customers.find((c) => c.id === cId);
    setAddr(matched?.addr || "");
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custId) return;
    const activeLines = items.filter((it) => it.invId);
    if (activeLines.length === 0) {
      alert("Please select at least one item to receipt.");
      return;
    }

    // Live Stock Validation — Block submission on frontend if items qty exceed warehouse availability
    const stockOuts = activeLines.filter((l) => {
      const invItem = inventory.find((it) => it.id === l.invId);
      return invItem && l.qty > invItem.stock;
    });

    if (stockOuts.length > 0) {
      const errorMsg = stockOuts
        .map((l) => {
          const invItem = inventory.find((it) => it.id === l.invId);
          return `"${l.name}": requires ${l.qty}, but only ${invItem?.stock} is available.`;
        })
        .join("\n");
      alert(`INSUFFICIENT STOCK ERROR:\n${errorMsg}\n\nPlease adjust the quantities or replenish inventory before receipting.`);
      return;
    }

    const customerObj = customers.find((c) => c.id === custId);
    const totalCalculated = activeLines.reduce((s, it) => s + it.qty * it.price, 0);

    onAddReceipt({
      custId,
      customer: customerObj?.name || "",
      addr,
      date,
      method,
      invRef,
      notes,
      items: activeLines,
      total: totalCalculated,
      bankDetails,
    });

    setIsModalOpen(false);
    setCustId("");
    setAddr("");
    setDate(new Date().toISOString().split("T")[0]);
    setMethod("");
    setInvRef("");
    setNotes("");
    setBankDetails("");
    setSelectedBankId("none");
    setItems([{ invId: "", name: "", qty: 1, price: 0 }]);
  };

  const totalCalculated = items.reduce((s, row) => s + (row.qty || 0) * (row.price || 0), 0);

  const filteredReceipts = receipts.filter((r) =>
    [r.id, r.customer, r.invRef, r.method]
      .filter(Boolean)
      .some((prop) => prop!.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const triggerDirectPrint = () => {
    const printContent = document.getElementById("selected-receipt-view")?.innerHTML;
    if (!printContent) return;

    const win = window.open("", "_blank", "width=850,height=960");
    if (!win) {
      alert("Please allow popups to export printable receipts.");
      return;
    }

    win.document.write(`
      <html>
        <head>
          <title>MedAwa ERP — Receipt Export</title>
          <style>
            body { font-family: 'Segoe UI', system-ui, sans-serif; font-size: 13px; color: #1e293b; padding: 40px; background: #fff; }
            h2 { font-size: 20px; font-weight: 800; color: #1a7a4a; }
            p { font-size: 11px; color: #64748b; margin-top: 4px; }
            .header-bar { border-bottom: 3px solid #1a7a4a; padding-bottom: 14px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
            .badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
            .b-paid { background: #dcfce7; color: #15803d; }
            .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
            .billing-card { background: #f8fafc; padding: 14px; border-radius: 8px; border: 1px solid #e2e8f0; }
            .section-lbl { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: .06em; margin-bottom: 6px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th { background: #1a7a4a; color: #fff; padding: 9px 12px; font-size: 12px; text-transform: uppercase; font-weight: 700; }
            td { padding: 9px 12px; border-bottom: 1px solid #e2e8f0; }
            td.amount { text-align: right; font-variant-numeric: tabular-nums; }
            tr.grand-total { background: #f0fdf4; border-top: 2px solid #1a7a4a; font-weight: 800; font-size: 14px; }
            tr.grand-total td { padding: 12px; font-size: 15px; color: #1a7a4a; }
            .success-msg { background: #dcfce7; border: 1px solid #bbf7d0; border-radius: 8px; padding: 14px; text-align: center; margin-bottom: 16px; color: #15803d; }
            .success-msg h4 { font-weight: 700; margin-bottom: 3px; }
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

  const getUnpaidInvoices = () => {
    return invoices.filter((i) => i.status !== "paid" && i.status !== "cancelled");
  };

  return (
    <div className="space-y-4">
      {/* Metrics widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Receipts count
          </span>
          <span className="text-xl md:text-2xl font-black text-slate-800 tracking-tight leading-none block mt-1">
            {receipts.length}
          </span>
          <span className="text-[9px] text-[#1a7a4a] font-bold block mt-1.5 font-semibold">
            historical sales logs
          </span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Total Revenue Collected
          </span>
          <span className="text-xl md:text-2xl font-black text-[#1a7a4a] tracking-tight leading-none block mt-1">
            {fmt(totalReceived)}
          </span>
          <span className="text-[9px] text-slate-400 font-bold block mt-1.5 font-semibold">
            cash flow cleared in bank
          </span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Collected — June 2026
          </span>
          <span className="text-xl md:text-2xl font-black text-slate-800 tracking-tight leading-none block mt-1">
            {fmt(totalThisMonth)}
          </span>
          <span className="text-[9px] text-slate-400 font-bold block mt-1.5 font-semibold block uppercase">
            {currentMonthPrefix}
          </span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Collected Today
          </span>
          <span className="text-xl md:text-2xl font-black text-slate-800 tracking-tight leading-none block mt-1">
            {fmt(totalToday)}
          </span>
          <span className="text-[9px] text-slate-450 font-bold block mt-1.5 tracking-wide">
            {fmtD(todayStr)}
          </span>
        </div>
      </div>

      {/* Toolbar controls */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="flex-1 max-w-sm relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search receipt transaction ledgers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 border border-slate-200 bg-white rounded-xl text-slate-800 text-xs focus:outline-none focus:border-emerald-600 transition"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setIsInvoicePickerOpen(true)}
              className="bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 px-4 py-2 rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <FileSpreadsheet size={14} className="text-slate-500" /> From Invoice
            </button>
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-[#1a7a4a] text-white hover:bg-[#115332] px-4 py-2 rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Plus size={15} /> Raise Receipt
            </button>
          </div>
        </div>

        {/* Desktop Directory Table */}
        <div className="hidden md:block overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                <th className="py-2.5 px-4">Receipt #</th>
                <th className="py-2.5 px-4">Payment Date</th>
                <th className="py-2.5 px-4 font-bold text-slate-500">Customer</th>
                <th className="py-2.5 px-4">Invoice ref</th>
                <th className="py-2.5 px-4">Items / Descriptions</th>
                <th className="py-2.5 px-4 text-right">Sum received</th>
                <th className="py-2.5 px-4 text-center">Pathway</th>
                <th className="py-2.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredReceipts.map((r, i) => (
                <tr key={r.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-4 font-bold text-emerald-600">{r.id}</td>
                  <td className="py-3 px-4 text-slate-400 font-medium">{fmtD(r.date)}</td>
                  <td className="py-3 px-4 font-bold text-slate-800">{r.customer}</td>
                  <td className="py-3 px-4 font-bold text-sky-600">{r.invRef || <span className="text-slate-350">Manual</span>}</td>
                  <td className="py-3 px-4 text-slate-500 max-w-[150px] truncate">{r.items.map((it) => `${it.name} x${it.qty}`).join(", ")}</td>
                  <td className="py-3 px-4 font-extrabold text-right text-emerald-600">{fmt(r.total)}</td>
                  <td className="py-3 px-4 text-center">
                    <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                      {r.method}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => setPrintedReceipt(r)}
                        className="p-1 text-slate-600 hover:text-emerald-700 hover:bg-slate-50 rounded border border-transparent hover:border-slate-200 transition cursor-pointer"
                        title="Display Printable Receipt"
                      >
                        <Printer size={13} />
                      </button>
                      <button
                        onClick={() => onDeleteReceipt(r.id, `${r.id}: ${r.customer}`)}
                        disabled={!isAdmin}
                        className={`text-red-500 hover:text-red-700 p-1 rounded hover:bg-rose-50 transition cursor-pointer inline-flex items-center justify-center ${
                          !isAdmin && "opacity-0 pointer-events-none"
                        }`}
                        title="Delete receipt — automatic stock rollback and invoice status recovery occurs (Admin Only)"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredReceipts.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-xs text-slate-400 italic">
                    No matching cash receipts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile View */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredReceipts.map((r, i) => (
            <div key={r.id} className="p-4 space-y-3">
              <div className="flex justify-between items-start">
                <span className="font-extrabold text-emerald-600 text-xs">{r.id}</span>
                <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                  {r.method}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Client name</span>
                  <span className="font-semibold text-slate-700">{r.customer}</span>
                </div>
                <div className="flex flex-col text-right">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Amount Received</span>
                  <span className="font-bold text-emerald-600">{fmt(r.total)}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Invoice Ref</span>
                  <span className="font-bold text-slate-600">{r.invRef || "Manual"}</span>
                </div>
                <div className="flex flex-col text-right">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Paid Date</span>
                  <span className="font-medium text-slate-500">{fmtD(r.date)}</span>
                </div>
              </div>

              {/* Mobile Actions Block */}
              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <button
                  onClick={() => setPrintedReceipt(r)}
                  className="text-xs font-bold text-slate-600 hover:text-emerald-700 px-3 py-1 bg-slate-50 border border-slate-200 rounded flex items-center gap-1 cursor-pointer"
                >
                  <Printer size={12} /> Print Preview
                </button>
                {isAdmin && (
                  <button
                    onClick={() => onDeleteReceipt(r.id, `${r.id}: ${r.customer}`)}
                    className="p-1 px-2 text-red-500 hover:text-red-700 hover:bg-rose-50 border border-transparent hover:border-red-100 rounded transition cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Receipt From Invoice Selector Modal */}
      {isInvoicePickerOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg border border-slate-200 overflow-hidden shadow-2xl flex flex-col max-h-[80vh] animate-in zoom-in duration-150">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                <FileText size={16} className="text-[#1a7a4a]" />
                <span>Select Invoice to Receipt</span>
              </h3>
              <button
                onClick={() => setIsInvoicePickerOpen(false)}
                className="w-7 h-7 border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition"
              >
                ✕
              </button>
            </div>
            <div className="p-4 border-b border-slate-100 text-[11px] text-slate-400 font-semibold leading-relaxed">
              Select any pending or overdue billing ledger below. Associated clients, addresses, POs, and dynamic item rows will be fetched instantly.
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {getUnpaidInvoices().map((inv) => (
                <div
                  key={inv.id}
                  className="p-3 border border-slate-200 rounded-xl hover:bg-slate-50 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <b className="text-sky-600 font-extrabold">{inv.id}</b>
                      <span className="font-extrabold text-slate-700">{inv.customer}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-semibold mt-1">
                      Due: {fmtD(inv.due)} · PO: {inv.po || "—"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-slate-700">{fmt(invTotal(inv.items))}</span>
                    <button
                      type="button"
                      onClick={() => {
                        prefillFromInvoice(inv);
                        setIsInvoicePickerOpen(false);
                      }}
                      className="bg-[#1a7a4a] text-white hover:bg-[#115332] hover:shadow px-3 py-1.5 rounded-lg font-bold transition text-[10px] cursor-pointer"
                    >
                      Select
                    </button>
                  </div>
                </div>
              ))}
              {getUnpaidInvoices().length === 0 && (
                <div className="text-center py-12 text-slate-400 italic text-xs">
                  No unpaid invoices currently registered in the database.
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setIsInvoicePickerOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 border border-slate-200 rounded-xl bg-white hover:bg-slate-100 transition cursor-pointer"
              >
                Close Picker
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Receipt Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden border border-slate-200 animate-in slide-in-from-bottom duration-200">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                <Receipt size={16} className="text-[#1a7a4a]" />
                <span>Issue Transaction Receipt (Cash Clearance)</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-7 h-7 border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit}>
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

                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Physical Address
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
                      Payment Clearance Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Payment Pathway Channel *
                    </label>
                    <select
                      required
                      value={method}
                      onChange={(e) => setMethod(e.target.value)}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none"
                    >
                      <option value="">— Select gateway channel —</option>
                      <option>Cash</option>
                      <option>Bank transfer</option>
                      <option>Mobile money</option>
                      <option>Card</option>
                      <option>Cheque</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Invoice Reference Link (Optional)
                    </label>
                    <select
                      value={invRef}
                      onChange={(e) => setInvRef(e.target.value)}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none"
                    >
                      <option value="">— None / manual cash entry —</option>
                      {invoices.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.id} — {inv.customer} ({fmt(invTotal(inv.items))}) [{inv.status}]
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Stock selections items row dynamic */}
                  <div className="sm:col-span-2 pt-2 border-t border-slate-100 space-y-2">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                      Receipted Item Lines (Select Catalog Models)
                    </span>
                    <div className="space-y-2">
                      {items.map((row, idx) => {
                        const matchedInventoryItem = inventory.find((it) => it.id === row.invId);
                        const isStockExceeded = matchedInventoryItem && row.qty > matchedInventoryItem.stock;

                        return (
                          <div key={idx} className="flex gap-2 items-center flex-wrap sm:flex-nowrap">
                            <select
                              value={row.invId}
                              onChange={(e) => handleItemProductChange(idx, e.target.value)}
                              className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none min-w-[200px]"
                            >
                              <option value="">— Select item —</option>
                              {inventory.map((it) => (
                                <option key={it.id} value={it.id}>
                                  {it.name} — ({it.cat}) [{it.stock} in stock]
                                </option>
                              ))}
                            </select>
                            <div className="flex gap-2 items-center">
                              <input
                                type="number"
                                min="1"
                                value={row.qty}
                                onChange={(e) => updateItemQty(idx, parseInt(e.target.value))}
                                placeholder="Qty"
                                className={`w-16 px-1.5 py-1.5 border rounded-xl text-slate-800 text-xs text-center focus:outline-none ${
                                  isStockExceeded
                                    ? "border-red-400 bg-red-50 text-red-700 animate-pulse"
                                    : "border-slate-200 bg-slate-50"
                                }`}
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
                            {isStockExceeded && (
                              <span className="w-full text-red-600 text-[10px] font-bold block pl-1">
                                ⚠ Insufficient Stock! Only {matchedInventoryItem.stock} available.
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => setItems([...items, { invId: "", name: "", qty: 1, price: 0 }])}
                      className="text-[#1a7a4a] hover:text-[#115332] font-semibold text-[11px] flex items-center gap-0.5 cursor-pointer pt-1"
                    >
                      + Add Item Row
                    </button>
                  </div>

                  {/* Calculations total */}
                  <div className="sm:col-span-2 pt-2 border-t border-slate-100 flex items-center justify-between text-right">
                    <span className="text-xs font-bold text-slate-400">TOTAL DEPOSIT COLLECTED:</span>
                    <span className="text-lg font-black text-[#1a7a4a]">{fmt(totalCalculated)}</span>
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
                      Additional Memo Notes
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Wire transfer cleared in full..."
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex gap-2 flex-row-reverse">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#1a7a4a] hover:bg-[#115332] rounded-xl shadow transition cursor-pointer"
                >
                  Issue Receipt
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

      {/* Printable Receipt Overlay Preview */}
      {printedReceipt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl border border-slate-200 overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-in zoom-in duration-200">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h4 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <Printer size={14} /> Printable Receipt Preview
              </h4>
              <button
                onClick={() => setPrintedReceipt(null)}
                className="w-7 h-7 border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 sm:p-8" id="selected-receipt-view">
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
                    <span style={{ fontSize: "22px", fontWeight: 800, trackingWidth: "-1px" }}>RECEIPT</span>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#1a7a4a", marginTop: "2px" }}>
                      {printedReceipt.id}
                    </div>
                    {printedReceipt.invRef && (
                      <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                        Invoice ref: <strong>{printedReceipt.invRef}</strong>
                      </div>
                    )}
                    <div style={{ marginTop: "6px" }}>
                      <span className="badge b-paid">PAID</span>
                    </div>
                  </div>
                </div>

                <div className="details-grid">
                  <div className="billing-card">
                    <div className="section-lbl">Received from</div>
                    <div style={{ fontSize: "14px", fontWeight: 700 }}>
                      {printedReceipt.customer}
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                      {printedReceipt.addr}
                    </div>
                  </div>
                  <div className="billing-card text-slate-600 font-semibold space-y-1.5 flex flex-col justify-center">
                    <div>Date: <b className="text-slate-800">{fmtD(printedReceipt.date)}</b></div>
                    <div>Payment Pathway: <b className="text-[#1a7a4a] block uppercase text-[10px] mt-0.5">{printedReceipt.method}</b></div>
                    <div>Issued by: <b className="text-slate-800">MedAwa Operations</b></div>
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
                    {printedReceipt.items.map((it, idx) => (
                      <tr key={idx}>
                        <td>{it.name}</td>
                        <td style={{ textAlign: "center" }}>{it.qty}</td>
                        <td style={{ textAlign: "right" }}>{fmt(it.price)}</td>
                        <td style={{ textAlign: "right", fontWeight: 700 }}>{fmt(it.qty * it.price)}</td>
                      </tr>
                    ))}
                    <tr className="grand-total">
                      <td colSpan={3} style={{ borderBottom: "none" }}>
                        AMOUNT CLEARANCE DEPOSIT TOTAL (USD)
                      </td>
                      <td style={{ textAlign: "right", borderBottom: "none" }}>
                        {fmt(printedReceipt.total)}
                      </td>
                    </tr>
                  </tbody>
                </table>

                {printedReceipt.bankDetails && (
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
                    {printedReceipt.bankDetails}
                  </div>
                )}

                {printedReceipt.notes && (
                  <div
                    style={{
                      background: "#f8fafc",
                      padding: "10px 12px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      color: "#374151",
                      marginBottom: "14px",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    <strong>Memos / Reference notes:</strong> {printedReceipt.notes}
                  </div>
                )}

                <div className="success-msg">
                  <h4>✓ PAYMENT CONFIRMED AND RECEIVED IN FULL</h4>
                  <p style={{ margin: 0, fontSize: "10px", marginTop: "2px", opacity: "0.9" }}>
                    This receipt serves as official transaction proof. MedAwa thanks you for your business.
                  </p>
                </div>

                <div className="footer-info">
                  Thank you for choosing MedAwa International · Receipt {printedReceipt.id} · Confidential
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
                onClick={() => setPrintedReceipt(null)}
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
