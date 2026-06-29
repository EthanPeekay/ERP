import React, { useState } from "react";
import { CreditCard, Search, Plus, Trash2, Calendar, DollarSign, Wallet } from "lucide-react";
import { Expense } from "../types";
import { fmt, fmtD } from "../utils";

interface ExpendituresProps {
  expenses: Expense[];
  onAddExpense: (expense: Omit<Expense, "id">) => void;
  onDeleteExpense: (id: string, label: string) => void;
  isAdmin: boolean;
}

export default function Expenditures({
  expenses,
  onAddExpense,
  onDeleteExpense,
  isAdmin,
}: ExpendituresProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [cat, setCat] = useState("Salaries");
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [paidby, setPaidby] = useState("");

  const thisMonthExpenses = expenses.filter((e) => e.date.startsWith("2026-06"));
  const monTotal = thisMonthExpenses.reduce((s, e) => s + e.amount, 0);
  const annTotal = expenses.reduce((s, e) => s + e.amount, 0);

  const categoriesMap: { [key: string]: number } = {};
  expenses.forEach((e) => {
    categoriesMap[e.cat] = (categoriesMap[e.cat] || 0) + e.amount;
  });
  const topCategoryEntry = Object.entries(categoriesMap).sort((a, b) => b[1] - a[1])[0];

  const filteredExpenses = expenses.filter((e) =>
    [e.desc, e.cat, e.paidby]
      .filter(Boolean)
      .some((prop) => prop!.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amtNum = parseFloat(amount);
    if (isNaN(amtNum) || amtNum <= 0) return;
    onAddExpense({
      date,
      cat,
      desc,
      amount: amtNum,
      paidby,
    });
    setIsModalOpen(false);
    setDate(new Date().toISOString().split("T")[0]);
    setCat("Salaries");
    setDesc("");
    setAmount("");
    setPaidby("");
  };

  return (
    <div className="space-y-5">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-red-100 text-red-600 rounded-xl">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
              Outgoing — June 2026
            </span>
            <span className="text-lg font-black text-slate-800 tracking-tight leading-none block mt-1">
              {fmt(monTotal)}
            </span>
            <span className="text-[9px] text-slate-400 font-bold block mt-1">
              Across {thisMonthExpenses.length} transactions
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-rose-100 text-[#fa3056] rounded-xl">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
              Annual Cumulative Total
            </span>
            <span className="text-lg font-black text-slate-800 tracking-tight leading-none block mt-1">
              {fmt(annTotal)}
            </span>
            <span className="text-[9px] text-slate-400 font-bold block mt-1">
              Full calendar fiscal year 2026
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-cyan-100 text-cyan-600 rounded-xl">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
              Top Expenditure Line
            </span>
            <span className="text-base font-black text-slate-800 tracking-tight leading-none block mt-1.5 truncate">
              {topCategoryEntry ? topCategoryEntry[0] : "—"}
            </span>
            <span className="text-[9px] text-slate-400 font-bold block mt-1">
              Spent: {topCategoryEntry ? fmt(topCategoryEntry[1]) : "—"}
            </span>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex-1 max-w-md relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search expenditures by categories or accounts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-white rounded-xl text-slate-800 text-xs focus:outline-none focus:border-emerald-600 transition"
          />
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-[#1a7a4a] text-white hover:bg-[#115332] px-4 py-2 rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Plus size={15} /> Record Expense
        </button>
      </div>

      {/* Main Expenditures Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="text-[#1a7a4a] w-4 h-4" />
            <h3 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">
              Expenditure Ledgers
            </h3>
          </div>
          <span className="bg-slate-100 border border-slate-200 text-slate-500 text-[10px] font-bold px-2 py-0.5 rounded-full">
            {filteredExpenses.length} Record{filteredExpenses.length === 1 ? "" : "s"}
          </span>
        </div>

        {/* Desktop View */}
        <div className="hidden md:block overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                <th className="py-2.5 px-4 uppercase tracking-wider">Expense Date</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Category</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Description details</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Amount Paid</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Paid via account</th>
                <th className="py-2.5 px-4 text-center uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredExpenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-4 text-slate-500 font-medium">{fmtD(exp.date)}</td>
                  <td className="py-2.5 px-4">
                    <span className="bg-[#fff1f2] border border-rose-100 text-rose-700 px-2.5 py-0.5 rounded-full font-bold">
                      {exp.cat}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-slate-800 font-bold max-w-sm truncate">
                    {exp.desc || "—"}
                  </td>
                  <td className="py-2.5 px-4 font-black text-rose-600">{fmt(exp.amount)}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-500">{exp.paidby || "—"}</td>
                  <td className="py-2.5 px-4 text-center">
                    <button
                      onClick={() => onDeleteExpense(exp.id, `${exp.cat}: ${exp.desc}`)}
                      disabled={!isAdmin}
                      className={`text-red-500 hover:text-red-700 p-1 rounded hover:bg-rose-50 transition cursor-pointer inline-flex items-center justify-center ${
                        !isAdmin && "opacity-0 pointer-events-none"
                      }`}
                      title="Delete expense (Admin Only)"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredExpenses.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-xs text-slate-400 italic">
                    No expenditure records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile View */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredExpenses.map((exp) => (
            <div key={exp.id} className="p-4 space-y-3">
              <div className="flex justify-between items-start">
                <span className="bg-rose-50 border border-rose-100 text-rose-700 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                  {exp.cat}
                </span>
                <span className="font-extrabold text-sm text-rose-600">{fmt(exp.amount)}</span>
              </div>
              <div className="text-xs text-slate-700 font-bold leading-tight">
                {exp.desc}
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 font-bold">
                <div className="flex items-center gap-1">
                  <Calendar size={12} />
                  <span>{fmtD(exp.date)}</span>
                </div>
                <div>Account: {exp.paidby || "—"}</div>
              </div>
              {isAdmin && (
                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <button
                    onClick={() => onDeleteExpense(exp.id, `${exp.cat}: ${exp.desc}`)}
                    className="text-red-500 hover:text-red-700 font-bold text-xs flex items-center gap-1 px-2.5 py-1 rounded bg-rose-50 border border-red-100 cursor-pointer"
                  >
                    <Trash2 size={12} /> Delete Record
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Record Expense Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 animate-in slide-in-from-bottom duration-200">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                <CreditCard size={16} className="text-rose-600" />
                <span>Record New Expenditure</span>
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
                <div className="grid grid-cols-1 gap-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                        Date *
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
                        Category
                      </label>
                      <select
                        value={cat}
                        onChange={(e) => setCat(e.target.value)}
                        className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none"
                      >
                        <option>Salaries</option>
                        <option>Rent</option>
                        <option>Equipment</option>
                        <option>Utilities</option>
                        <option>Supplies</option>
                        <option>Marketing</option>
                        <option>Transport</option>
                        <option>Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Description / Ledger Details
                    </label>
                    <input
                      type="text"
                      required
                      value={desc}
                      onChange={(e) => setDesc(e.target.value)}
                      placeholder="List details of current expenditure..."
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                        Amount Paid (USD) *
                      </label>
                      <input
                        type="number"
                        required
                        min="0.01"
                        step="0.01"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                        Paid via Account
                      </label>
                      <input
                        type="text"
                        value={paidby}
                        onChange={(e) => setPaidby(e.target.value)}
                        placeholder="e.g. Bank/Cash/Card"
                        className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex gap-2 flex-row-reverse">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow transition cursor-pointer"
                >
                  Record Ledger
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
