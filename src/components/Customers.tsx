import React, { useState } from "react";
import { Users, Search, Plus, Trash2, Mail, Phone, MapPin, Receipt, FileText, CheckCircle2 } from "lucide-react";
import { Customer, Invoice } from "../types";
import { fmt, invTotal } from "../utils";

interface CustomersProps {
  customers: Customer[];
  invoices: Invoice[];
  onAddCustomer: (customer: Omit<Customer, "id">) => void;
  onDeleteCustomer: (id: string, name: string) => void;
  onSelectCustomerForInvoice: (custId: string) => void;
  onSelectCustomerForReceipt: (custId: string) => void;
  isAdmin: boolean;
}

export default function Customers({
  customers,
  invoices,
  onAddCustomer,
  onDeleteCustomer,
  onSelectCustomerForInvoice,
  onSelectCustomerForReceipt,
  isAdmin,
}: CustomersProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [addr, setAddr] = useState("");
  
  // Credit status defaults
  const [creditLimit, setCreditLimit] = useState<number>(2000);
  const [creditTerms, setCreditTerms] = useState<string>("Net 30");
  const [creditApproved, setCreditApproved] = useState<boolean>(false);

  const calculateBalance = (custId: string) => {
    return invoices
      .filter((i) => i.custId === custId && i.status !== "paid")
      .reduce((s, i) => s + invTotal(i.items), 0);
  };

  const filteredCustomers = customers.filter((c) =>
    [c.name, c.email, c.phone, c.city, c.addr, c.creditTerms]
      .filter(Boolean)
      .some((prop) => prop!.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddCustomer({ 
      name, 
      email, 
      phone, 
      city, 
      addr,
      creditLimit: creditApproved ? creditLimit : 0,
      creditTerms: creditApproved ? creditTerms : undefined,
      creditApproved
    });
    setIsModalOpen(false);
    setName("");
    setEmail("");
    setPhone("");
    setCity("");
    setAddr("");
    setCreditLimit(2000);
    setCreditTerms("Net 30");
    setCreditApproved(false);
  };

  return (
    <div className="space-y-4">
      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex-1 max-w-md relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search CRM profile records..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-white rounded-xl text-slate-800 text-xs focus:outline-none focus:border-emerald-600 transition"
          />
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-[#1a7a4a] text-white hover:bg-[#115332] px-4 py-2 rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Plus size={15} /> Add Customer
        </button>
      </div>

      {/* Main Table Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="text-[#1a7a4a] w-4 h-4" />
            <h3 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">
              Customer CRM Directory
            </h3>
          </div>
          <span className="bg-slate-100 border border-slate-200 text-slate-500 text-[10px] font-bold px-2 py-0.5 rounded-full">
            {filteredCustomers.length} Profile{filteredCustomers.length === 1 ? "" : "s"}
          </span>
        </div>

        {/* Desktop View */}
        <div className="hidden md:block overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                <th className="py-2.5 px-4 uppercase tracking-wider">Full name</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Contact Detail</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Location / Address</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Credit standing (AR)</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Balance due</th>
                <th className="py-2.5 px-4 text-center uppercase tracking-wider">Fulfillment Shortcuts & Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredCustomers.map((c) => {
                const bal = calculateBalance(c.id);
                const hasCredit = c.creditApproved;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-bold text-slate-800">
                      <div>{c.name}</div>
                      {hasCredit && (
                        <span className="text-[9px] text-[#1a7a4a] bg-emerald-50 px-1 py-0.2 rounded font-extrabold uppercase tracking-wide">
                          Credit Active
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{c.phone || "—"}</div>
                      <div className="text-[10px] text-sky-650 font-medium text-sky-600">{c.email || "—"}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-700">{c.city || "—"}</div>
                      <div className="text-[10px] text-slate-400 max-w-[200px] truncate" title={c.addr}>
                        {c.addr || "—"}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {hasCredit ? (
                        <div className="space-y-0.5">
                          <span className="text-[10px] text-slate-700 font-bold block">
                            Terms: <span className="text-emerald-800 font-extrabold">{c.creditTerms || "Net 30"}</span>
                          </span>
                          <span className="text-[9px] text-slate-400 font-medium block">
                            Limit: <span className="font-mono text-slate-600">{fmt(c.creditLimit || 0)}</span>
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[10px]">COD / Cash-Only</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold">
                      {bal > 0 ? (
                        <div className="space-y-1">
                          <span className="bg-amber-50 border border-amber-200 text-amber-700 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                            {fmt(bal)}
                          </span>
                          {hasCredit && bal > (c.creditLimit || 0) && (
                            <span className="text-[9px] text-red-600 font-bold block">
                              ⚠️ Limit Exceeded!
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-0.5 rounded-full text-[10px] font-bold">
                          Paid / In Good Standing
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex gap-2 justify-center items-center">
                        <button
                          onClick={() => onSelectCustomerForInvoice(c.id)}
                          className="bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-150 px-2 py-1 rounded-lg text-[10px] font-bold shadow-sm transition inline-flex items-center gap-1 cursor-pointer"
                          title="Raise credit sale or commercial Invoice"
                        >
                          <FileText size={11} /> + Invoice
                        </button>
                        <button
                          onClick={() => onSelectCustomerForReceipt(c.id)}
                          className="bg-emerald-50 text-[#1a7a4a] hover:bg-emerald-100 border border-emerald-150 px-2 py-1 rounded-lg text-[10px] font-bold shadow-sm transition inline-flex items-center gap-1 cursor-pointer"
                          title="Log standard bank deposit, cash or credit settlement receipt"
                        >
                          <Receipt size={11} /> + Receipt
                        </button>
                        <button
                          onClick={() => onDeleteCustomer(c.id, c.name)}
                          disabled={!isAdmin}
                          className={`text-red-500 hover:text-red-700 p-1 rounded-lg hover:bg-red-50 transition cursor-pointer inline-flex items-center justify-center ${
                            !isAdmin && "opacity-0 pointer-events-none"
                          }`}
                          title="Delete customer crm profile"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredCustomers.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-xs text-slate-400 italic">
                    No customer profile records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile View Card Layout */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredCustomers.map((c) => {
            const bal = calculateBalance(c.id);
            const hasCredit = c.creditApproved;
            return (
              <div key={c.id} className="p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-800 leading-none">{c.name}</h4>
                    {hasCredit && (
                      <span className="text-[9px] text-[#1a7a4a] font-bold uppercase tracking-wider mt-1 block">
                        Credit Account: {c.creditTerms || "Net 30"}
                      </span>
                    )}
                  </div>
                  {bal > 0 ? (
                    <span className="bg-amber-50 border border-amber-200 text-amber-700 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                      {fmt(bal)}
                    </span>
                  ) : (
                    <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                      Clear
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Mail size={13} className="text-slate-400 flex-shrink-0" />
                    <span className="truncate text-sky-600 font-medium">{c.email || "—"}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone size={13} className="text-slate-400" />
                    <span>{c.phone || "—"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 col-span-2 min-w-0">
                    <MapPin size={13} className="text-slate-400 flex-shrink-0" />
                    <span className="truncate">{c.addr || c.city || "—"}</span>
                  </div>
                  {hasCredit && (
                    <div className="col-span-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Credit line stats</span>
                      <span className="text-xs text-slate-700 font-bold block">
                        Approved Max: {fmt(c.creditLimit || 0)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 justify-between items-center text-xs">
                  <div className="flex gap-2">
                    <button
                      onClick={() => onSelectCustomerForInvoice(c.id)}
                      className="bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-100 px-2.5 py-1.5 rounded-lg font-bold text-[10px]"
                    >
                      + Bill Invoice
                    </button>
                    <button
                      onClick={() => onSelectCustomerForReceipt(c.id)}
                      className="bg-emerald-50 hover:bg-emerald-100 text-[#1a7a4a] border border-emerald-100 px-2.5 py-1.5 rounded-lg font-bold text-[10px]"
                    >
                      + Settlement Receipt
                    </button>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => onDeleteCustomer(c.id, c.name)}
                      className="text-red-500 hover:text-red-700 p-1.5 rounded hover:bg-red-50"
                      title="Delete customer profile"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Customer Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-200 animate-in slide-in-from-bottom duration-200">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                <Users size={16} className="text-emerald-700" />
                <span>Register New CRM Profile</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-7 h-7 border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@example.com"
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+263 77 000 0000"
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Harare"
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Full Physical Address
                    </label>
                    <input
                      type="text"
                      value={addr}
                      onChange={(e) => setAddr(e.target.value)}
                      placeholder="e.g. Street, Suburb, Harare, Zimbabwe"
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  {/* CUSTOMER SALES CREDIT APPROVAL OPTIONS */}
                  <div className="sm:col-span-2 border-t pt-4 mt-2 space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="creditApprovedId"
                        checked={creditApproved}
                        onChange={(e) => setCreditApproved(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-[#1a7a4a] focus:ring-[#1a7a4a]"
                      />
                      <label htmlFor="creditApprovedId" className="text-xs font-bold text-slate-700 cursor-pointer flex items-center gap-1.5">
                        <CheckCircle2 size={15} className="text-[#1a7a4a]" />
                        <span>Enable Sales Credit Account for this client</span>
                      </label>
                    </div>

                    {creditApproved && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 bg-emerald-50/40 rounded-xl border border-emerald-100 animate-in slide-in-from-top duration-150">
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-extrabold text-[#145d38] uppercase tracking-wider">
                            Authorized Credit Limit ($)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={creditLimit}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              setCreditLimit(isNaN(val) ? 0 : val);
                            }}
                            className="px-3 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-800 text-xs focus:outline-none"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-extrabold text-[#145d38] uppercase tracking-wider">
                            Credit Repayment Terms
                          </label>
                          <select
                            value={creditTerms}
                            onChange={(e) => setCreditTerms(e.target.value)}
                            className="px-3 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-800 text-xs focus:outline-none animate-none"
                          >
                            <option value="Net 7">Net 7 Days</option>
                            <option value="Net 15">Net 15 Days</option>
                            <option value="Net 30">Net 30 Days</option>
                            <option value="Net 60">Net 60 Days</option>
                            <option value="COD">Cash on Delivery (COD)</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex gap-2 flex-row-reverse">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#1a7a4a] hover:bg-[#115332] rounded-xl shadow transition cursor-pointer"
                >
                  Create Profile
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
    </div>
  );
}
