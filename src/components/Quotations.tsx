import React, { useState } from "react";
import { ClipboardList, Search, Plus, Trash2, ArrowRightLeft, FileCheck2, ShoppingCart, UserPlus, Printer } from "lucide-react";
import { Quotation, Customer, InventoryItem, QuotationStatus } from "../types";
import { fmt, fmtD, invTotal, MEDAWA, LOGO_URL, BANK_OPTIONS } from "../utils";

interface QuotationsProps {
  quotations: Quotation[];
  customers: Customer[];
  inventory: InventoryItem[];
  onAddQuotation: (quotation: Omit<Quotation, "id">) => void;
  onDeleteQuotation: (id: string) => void;
  onUpdateQuotationStatus: (id: string, status: QuotationStatus) => void;
  onConvertQuotationToOrder: (quote: Quotation) => void;
  onConvertQuotationToInvoice: (quote: Quotation) => void;
  onAddCustomer: (customer: Omit<Customer, "id">) => Promise<Customer | null>;
  isAdmin: boolean;
}

export default function Quotations({
  quotations,
  customers,
  inventory,
  onAddQuotation,
  onDeleteQuotation,
  onUpdateQuotationStatus,
  onConvertQuotationToOrder,
  onConvertQuotationToInvoice,
  onAddCustomer,
  isAdmin,
}: QuotationsProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");

  // Raise Quotation Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [custId, setCustId] = useState("");
  const [addr, setAddr] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [validUntil, setValidUntil] = useState(() => {
    const future = new Date();
    future.setDate(future.getDate() + 30);
    return future.toISOString().split("T")[0];
  });
  const [status, setStatus] = useState<QuotationStatus>("draft");
  const [notes, setNotes] = useState("");
  const [bankDetails, setBankDetails] = useState('');
  const [selectedBankId, setSelectedBankId] = useState('none');
  const [selectedQuotationForPrint, setSelectedQuotationForPrint] = useState<Quotation | null>(null);
  const [items, setItems] = useState<{ invId: string; name: string; qty: number; price: number }[]>([
    { invId: "", name: "", qty: 1, price: 0 },
  ]);

  // Fast customer register trigger inside quotation modal
  const [isFastCustomerOpen, setIsFastCustomerOpen] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");
  const [newCustAddr, setNewCustAddr] = useState("");

  // Edit Status Modal states
  const [statusModalQuotation, setStatusModalQuotation] = useState<Quotation | null>(null);
  const [updatedStatus, setUpdatedStatus] = useState<QuotationStatus>("draft");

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

  const handleFastCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) return;

    const res = await onAddCustomer({
      name: newCustName.trim(),
      phone: newCustPhone.trim(),
      addr: newCustAddr.trim(),
    });

    if (res) {
      setCustId(res.id);
      setAddr(res.addr || "");
      setIsFastCustomerOpen(false);
      setNewCustName("");
      setNewCustPhone("");
      setNewCustAddr("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custId) {
      alert("Please select or create a customer profile first.");
      return;
    }
    const activeLines = items.filter((it) => it.invId);
    if (activeLines.length === 0) {
      alert("Please add at least one stock item to this quotation.");
      return;
    }

    const customerObj = customers.find((c) => c.id === custId);
    onAddQuotation({
      custId,
      customer: customerObj?.name || "",
      addr,
      date,
      validUntil,
      status,
      items: activeLines,
      notes,
      bankDetails,
    });

    setIsModalOpen(false);
    setCustId("");
    setAddr("");
    setDate(new Date().toISOString().split("T")[0]);
    const future = new Date();
    future.setDate(future.getDate() + 30);
    setValidUntil(future.toISOString().split("T")[0]);
    setStatus("draft");
    setNotes("");
    setBankDetails("");
    setSelectedBankId("none");
    setItems([{ invId: "", name: "", qty: 1, price: 0 }]);
  };

  const handleApplyQuotationStatus = () => {
    if (statusModalQuotation) {
      onUpdateQuotationStatus(statusModalQuotation.id, updatedStatus);
      setStatusModalQuotation(null);
    }
  };

  const totalCalculated = items.reduce((s, row) => s + (row.qty || 0) * (row.price || 0), 0);

  const filteredQuotations = quotations.filter((q) => {
    const matchesTab = activeTab === "all" || q.status === activeTab;
    const matchesSearch = [q.id, q.customer]
      .filter(Boolean)
      .some((prop) => prop!.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  const getBadgeClass = (status: QuotationStatus) => {
    switch (status) {
      case "approved":
        return "bg-emerald-50 text-emerald-700 border-emerald-150 font-bold";
      case "sent":
        return "bg-sky-50 text-sky-700 border-sky-150 font-bold";
      case "draft":
        return "bg-amber-50 text-amber-700 border-amber-150 font-bold";
      case "declined":
        return "bg-rose-50 text-rose-700 border-rose-150 font-bold";
      default:
        return "bg-slate-100 text-slate-600 border-slate-200 opacity-80";
    }
  };

  const triggerDirectPrint = () => {
    const printContent = document.getElementById("selected-quotation-view")?.innerHTML;
    if (!printContent) return;

    const win = window.open("", "_blank", "width=850,height=960");
    if (!win) {
      alert("Please allow popups to export printable forms.");
      return;
    }

    win.document.write(`
      <html>
        <head>
          <title>MedAwa ERP — Quotation Export</title>
          <style>
            body { font-family: 'Segoe UI', system-ui, sans-serif; font-size: 13px; color: #1e293b; padding: 40px; background: #fff; }
            h2 { font-size: 20px; font-weight: 800; color: #1a7a4a; }
            p { font-size: 11px; color: #64748b; margin-top: 4px; }
            .header-bar { border-bottom: 3px solid #1a7a4a; padding-bottom: 14px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
            .badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; background: #e0f2fe; color: #0369a1; }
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
          </script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-4">
      {/* Filtering Tabs */}
      <div className="flex gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl overflow-x-auto">
        {["all", "draft", "sent", "approved", "declined"].map((tab) => (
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

      {/* Main Grid Wrapper */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden animate-in fade-in duration-200">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="flex-1 max-w-sm relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search quotes by client or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 border border-slate-200 bg-white rounded-xl text-slate-800 text-xs focus:outline-none focus:border-emerald-600 transition"
            />
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-[#1a7a4a] text-white hover:bg-[#115332] px-4 py-2 rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Plus size={15} /> Raising Quotation
          </button>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 p-2 text-slate-500 border-b border-slate-200 font-semibold">
                <th className="py-2.5 px-4 font-bold text-slate-500 uppercase tracking-wider">Quote #</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Customer</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Quote Date</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Valid Until</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Details</th>
                <th className="py-2.5 px-4 uppercase tracking-wider text-right">Quote Total</th>
                <th className="py-2.5 px-4 uppercase tracking-wider text-center">Status</th>
                <th className="py-2.5 px-4 text-center uppercase tracking-wider">Convert to Operations</th>
                <th className="py-2.5 px-4 text-center uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredQuotations.map((q) => (
                <tr key={q.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-4 font-bold text-emerald-700">{q.id}</td>
                  <td className="py-3 px-4 font-bold text-slate-800">
                    <div>{q.customer}</div>
                    {q.addr && <span className="text-[10px] text-slate-400 block truncate font-medium max-w-[150px]">{q.addr}</span>}
                  </td>
                  <td className="py-3 px-4 text-slate-400 font-medium">{fmtD(q.date)}</td>
                  <td className="py-3 px-4 text-slate-400 font-medium">{fmtD(q.validUntil)}</td>
                  <td className="py-3 px-4 text-slate-500 font-semibold max-w-[160px] truncate">
                    {q.items.map((it) => `${it.name} x${it.qty}`).join(", ") || <span className="italic text-slate-300">No items</span>}
                  </td>
                  <td className="py-3 px-4 font-extrabold text-right text-slate-900">
                    {fmt(invTotal(q.items))}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-semibold border ${getBadgeClass(q.status)}`}>
                      {q.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => onConvertQuotationToOrder(q)}
                        className="py-1 px-2.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg flex items-center gap-1 shadow-sm border border-emerald-100 transition whitespace-nowrap cursor-pointer"
                        title="Book Order in Operations"
                      >
                        <ShoppingCart size={11} /> + Order
                      </button>
                      <button
                        onClick={() => onConvertQuotationToInvoice(q)}
                        className="py-1 px-2.5 text-[10px] font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg flex items-center gap-1 shadow-sm border border-sky-100 transition whitespace-nowrap cursor-pointer"
                        title="Raise active sales billing invoice"
                      >
                        <FileCheck2 size={11} /> + Invoice
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => setSelectedQuotationForPrint(q)}
                        className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded border border-transparent hover:border-emerald-100 transition cursor-pointer"
                        title="Print Quotation Form"
                      >
                        <Printer size={13} />
                      </button>
                      <button
                        onClick={() => {
                          setStatusModalQuotation(q);
                          setUpdatedStatus(q.status);
                        }}
                        className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded border border-transparent hover:border-emerald-100 transition cursor-pointer"
                        title="Edit quotation status parameters"
                      >
                        ✏
                      </button>
                      <button
                        onClick={() => onDeleteQuotation(q.id)}
                        disabled={!isAdmin}
                        className={`text-red-500 hover:text-red-700 p-1.5 rounded hover:bg-rose-50 transition cursor-pointer inline-flex items-center justify-center ${
                          !isAdmin && "opacity-0 pointer-events-none"
                        }`}
                        title="Delete quotation (Admin Only)"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredQuotations.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-xs text-slate-400 italic">
                    No matching quotation records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Grid View */}
        <div className="md:hidden divide-y divide-slate-150">
          {filteredQuotations.map((q) => (
            <div key={q.id} className="p-4 space-y-3">
              <div className="flex justify-between items-start">
                <span className="font-extrabold text-[#1a7a4a] text-xs">{q.id}</span>
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold border ${getBadgeClass(q.status)}`}>
                  {q.status}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Client name</span>
                  <span className="font-semibold text-slate-700">{q.customer}</span>
                </div>
                <div className="flex flex-col text-right">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Amount estimate</span>
                  <span className="font-extrabold text-slate-800">{fmt(invTotal(q.items))}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Quote Date</span>
                  <span className="font-semibold text-slate-600">{fmtD(q.date)}</span>
                </div>
                <div className="flex flex-col text-right">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Expiration Date</span>
                  <span className="font-semibold text-[#1a7a4a]">{fmtD(q.validUntil)}</span>
                </div>
                <div className="flex flex-col col-span-2">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Details list</span>
                  <span className="font-bold text-slate-500 truncate">
                    {q.items.map((it) => `${it.name} x${it.qty}`).join(", ") || "No items catalogued"}
                  </span>
                </div>
              </div>

              {/* Conversion Buttons on Mobile */}
              <div className="py-2 border-t border-b border-dashed border-slate-200">
                <span className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 block mb-1.5">Convert quotation to:</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onConvertQuotationToOrder(q)}
                    className="py-1.5 px-3 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-lg text-[10px] font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <ShoppingCart size={12} /> Sales Order
                  </button>
                  <button
                    onClick={() => onConvertQuotationToInvoice(q)}
                    className="py-1.5 px-3 bg-sky-50 text-sky-800 border border-sky-100 rounded-lg text-[10px] font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <FileCheck2 size={12} /> Active Invoice
                  </button>
                </div>
              </div>

              {/* Mobile Administration */}
              <div className="flex justify-between items-center pt-1">
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setSelectedQuotationForPrint(q)}
                    className="text-xs font-bold text-slate-600 hover:text-emerald-700 px-3 py-1 bg-slate-50 border border-slate-200 rounded flex items-center gap-1 cursor-pointer"
                  >
                    <Printer size={12} /> Print
                  </button>
                  <button
                    onClick={() => {
                      setStatusModalQuotation(q);
                      setUpdatedStatus(q.status);
                    }}
                    className="text-xs font-bold text-slate-600 hover:text-emerald-700 px-3 py-1 bg-slate-50 border border-slate-200 rounded flex items-center gap-1.5 cursor-pointer animate-none"
                  >
                    Configure Status
                  </button>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => onDeleteQuotation(q.id)}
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

      {/* Adjust quotation status dialog */}
      {statusModalQuotation && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm border border-slate-200 overflow-hidden shadow-2xl p-5 space-y-4">
            <h3 className="font-extrabold text-sm text-slate-800 border-b pb-2 uppercase tracking-wider">
              Change Quote Status Parameter
            </h3>
            <div className="space-y-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Select Status
                </label>
                <select
                  value={updatedStatus}
                  onChange={(e) => setUpdatedStatus(e.target.value as QuotationStatus)}
                  className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none"
                >
                  <option value="draft">Draft</option>
                  <option value="sent">Sent</option>
                  <option value="approved">Approved</option>
                  <option value="declined">Declined</option>
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setStatusModalQuotation(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyQuotationStatus}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#1a7a4a] hover:bg-[#115332] rounded-xl shadow transition cursor-pointer"
                >
                  Commit Updates
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Quotation Modal Wrapper */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden border border-slate-200 animate-in slide-in-from-bottom duration-250">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                <ClipboardList size={16} className="text-[#1a7a4a]" />
                <span>Publish New Premium Quotation Outline</span>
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
                  
                  {/* Customer field with dynamic options + fast register */}
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        Select Client Profile *
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsFastCustomerOpen(!isFastCustomerOpen)}
                        className="text-[#1a7a4a] hover:text-[#115332] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus size={12} /> Fast Register CRM Profile
                      </button>
                    </div>

                    {isFastCustomerOpen ? (
                      <div className="p-3.5 bg-emerald-50/50 border border-emerald-100 rounded-xl space-y-3 mt-1 animate-in slide-in-from-top duration-150">
                        <div className="text-[10px] font-extrabold uppercase text-emerald-800 tracking-wider">Fast Client CRM Registration</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            placeholder="Customer Name *"
                            value={newCustName}
                            onChange={(e) => setNewCustName(e.target.value)}
                            className="px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Phone Number"
                            value={newCustPhone}
                            onChange={(e) => setNewCustPhone(e.target.value)}
                            className="px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Primary Address"
                            value={newCustAddr}
                            onChange={(e) => setNewCustAddr(e.target.value)}
                            className="px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg text-xs sm:col-span-2"
                          />
                        </div>
                        <div className="flex gap-2 justify-end">
                          <button
                            type="button"
                            onClick={() => setIsFastCustomerOpen(false)}
                            className="px-3 py-1 bg-white border border-slate-200 text-slate-600 rounded-md text-[10px] font-bold cursor-pointer transition"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleFastCustomerSubmit}
                            className="px-3.5 py-1 bg-[#1a7a4a] text-white rounded-md text-[10px] font-bold shadow-sm hover:bg-[#115332] cursor-pointer transition"
                          >
                            Save Client Account
                          </button>
                        </div>
                      </div>
                    ) : (
                      <select
                        required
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
                    )}
                  </div>

                  {/* Delivery Address */}
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Delivery / Billing Location
                    </label>
                    <input
                      type="text"
                      value={addr}
                      onChange={(e) => setAddr(e.target.value)}
                      placeholder="Shipping address location..."
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  {/* Dating and Validity */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Quotation Date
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
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Validity Expiration Date
                    </label>
                    <input
                      type="date"
                      required
                      value={validUntil}
                      onChange={(e) => setValidUntil(e.target.value)}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none"
                    />
                  </div>

                  {/* Initial Status */}
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Initial Status State
                    </label>
                    <div className="grid grid-cols-2 gap-3 mt-1">
                      <label className={`flex items-center justify-center gap-1.5 p-2 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                        status === "draft" ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}>
                        <input
                          type="radio"
                          name="initial-status"
                          checked={status === "draft"}
                          onChange={() => setStatus("draft")}
                          className="sr-only"
                        />
                        <span>Draft Outline</span>
                      </label>
                      <label className={`flex items-center justify-center gap-1.5 p-2 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                        status === "sent" ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}>
                        <input
                          type="radio"
                          name="initial-status"
                          checked={status === "sent"}
                          onChange={() => setStatus("sent")}
                          className="sr-only"
                        />
                        <span>Sent to Client</span>
                      </label>
                    </div>
                  </div>

                  {/* Items selectors rows */}
                  <div className="sm:col-span-2 pt-2 border-t border-slate-100 space-y-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                      Select catalog clinical items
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
                                  {it.name} — [{it.stock} available]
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
                      className="text-[#1a7a4a] hover:text-[#115332] font-semibold text-[11px] flex items-center gap-0.5 cursor-pointer pt-1"
                    >
                      + Add Item Row
                    </button>
                  </div>

                  {/* Calculation Estimations */}
                  <div className="sm:col-span-2 pt-2 border-t border-slate-100 flex items-center justify-between text-right">
                    <span className="text-xs font-bold text-slate-400">ESTIMATED QUOTATION VALUE:</span>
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
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Quotation Notes / Terms description
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Terms valid for 30 calendar days due..."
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
                  Save Quotation Outline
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

      {/* Printable Quotation Overlay Preview */}
      {selectedQuotationForPrint && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl border border-slate-200 overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-in zoom-in duration-200">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h4 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <Printer size={14} /> Printable Quotation Preview
              </h4>
              <button
                onClick={() => setSelectedQuotationForPrint(null)}
                className="w-7 h-7 border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 sm:p-8" id="selected-quotation-view">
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
                    <span style={{ fontSize: "22px", fontWeight: 800, trackingWidth: "-1px" }}>QUOTATION</span>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#1a7a4a", marginTop: "2px" }}>
                      {selectedQuotationForPrint.id}
                    </div>
                    <div style={{ marginTop: "6px" }}>
                      <span className="badge">
                        {selectedQuotationForPrint.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="details-grid">
                  <div className="billing-card">
                    <div className="section-lbl">Client Quotation For</div>
                    <div style={{ fontSize: "14px", fontWeight: 700 }}>
                      {selectedQuotationForPrint.customer}
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                      {selectedQuotationForPrint.addr}
                    </div>
                  </div>
                  <div className="billing-card">
                    <table style={{ width: "100%", margin: 0, padding: 0 }}>
                      <tbody style={{ border: "none" }}>
                        <tr>
                          <td style={{ padding: "2px 0", fontSize: "11px", color: "#64748b", border: "none" }}>
                            Quote Date:
                          </td>
                          <td style={{ padding: "2px 0", fontSize: "11px", fontWeight: 700, border: "none", textAlign: "right" }}>
                            {fmtD(selectedQuotationForPrint.date)}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: "2px 0", fontSize: "11px", color: "#64748b", border: "none" }}>
                            Valid Until:
                          </td>
                          <td style={{ padding: "2px 0", fontSize: "11px", fontWeight: 700, border: "none", textAlign: "right", color: "#1a7a4a" }}>
                            {fmtD(selectedQuotationForPrint.validUntil)}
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
                    {selectedQuotationForPrint.items.map((it, idx) => (
                      <tr key={idx}>
                        <td>{it.name}</td>
                        <td style={{ textAlign: "center" }}>{it.qty}</td>
                        <td style={{ textAlign: "right" }}>{fmt(it.price)}</td>
                        <td style={{ textAlign: "right", fontWeight: 700 }}>{fmt(it.qty * it.price)}</td>
                      </tr>
                    ))}
                    <tr className="grand-total">
                      <td colSpan={3} style={{ borderBottom: "none" }}>
                        ESTIMATED QUOTATION TOTAL (USD)
                      </td>
                      <td style={{ textAlign: "right", borderBottom: "none" }}>
                        {fmt(invTotal(selectedQuotationForPrint.items))}
                      </td>
                    </tr>
                  </tbody>
                </table>

                {selectedQuotationForPrint.bankDetails && (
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
                    {selectedQuotationForPrint.bankDetails}
                  </div>
                )}

                {selectedQuotationForPrint.notes && (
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
                    <strong>Quotation Notes &amp; Terms:</strong>
                    <br />
                    {selectedQuotationForPrint.notes}
                  </div>
                )}

                <div className="warning-msg">
                  <h4>⚠️ QUOTATION ESTIMATE — NOT AN INVOICE OR RECEIPT</h4>
                  <p style={{ margin: 0, fontSize: "10px", lineHeight: "1.3", opacity: "0.85" }}>
                    This document represents an estimated pricing quotation subject to stock availability and MedAwa terms of trade.
                    Terms remain valid until <b>{fmtD(selectedQuotationForPrint.validUntil)}</b>.
                  </p>
                </div>

                <div className="footer-info">
                  Generated by MedAwa operations module · {selectedQuotationForPrint.id} · Confidential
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
                onClick={() => setSelectedQuotationForPrint(null)}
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
