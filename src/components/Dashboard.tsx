import React from "react";
import {
  TrendingUp,
  Clock,
  ArrowDownCircle,
  Wallet,
  Package,
  FileText,
  Receipt,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ShieldAlert
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import { Invoice, Order, Receipt as ReceiptType, InventoryItem } from "../types";
import { fmt, fmtD, invTotal, MN } from "../utils";

interface DashboardProps {
  invoices: Invoice[];
  orders: Order[];
  receipts: ReceiptType[];
  inventory: InventoryItem[];
  expenses: any[];
  onPageChange: (page: string) => void;
}

export default function Dashboard({
  invoices,
  orders,
  receipts,
  inventory,
  expenses,
  onPageChange,
}: DashboardProps) {
  // 1. Core financial calculations
  const generalInvoices = invoices.filter((i) => i.invoiceType !== "Proforma Invoice" && i.status !== "cancelled");
  const directReceipts = receipts.filter((r) => {
    if (!r.invRef) return true;
    const linkedInv = invoices.find((i) => i.id === r.invRef);
    if (linkedInv && linkedInv.invoiceType !== "Proforma Invoice" && linkedInv.status !== "cancelled") {
      return false;
    }
    return true;
  });

  const totalRevenue = generalInvoices.reduce((s, i) => s + invTotal(i.items), 0) + directReceipts.reduce((s, r) => s + (r.total || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
  const pendingOrders = orders.filter((o) => o.status === "pending").length;
  const netProfit = totalRevenue - totalExpenses;
  const totalInvoices = invoices.filter((i) => i.invoiceType !== "Proforma Invoice").length;
  const outstandingInvoices = invoices
    .filter((i) => i.invoiceType !== "Proforma Invoice" && (i.status === "pending" || i.status === "overdue"))
    .reduce((s, i) => s + invTotal(i.items), 0);

  // 2. Stock levels checks
  const outOfStockItems = inventory.filter((i) => i.stock === 0);
  const lowStockItems = inventory.filter((i) => i.stock > 0 && i.stock <= i.min);

  // 3. Prepare chart data dynamically completely from scratch with real data
  const baseMonthlyRev = Array(12).fill(0);
  const baseMonthlyExp = Array(12).fill(0);

  generalInvoices.forEach((i) => {
    const month = parseInt(i.date.split("-")[1], 10);
    if (!isNaN(month) && month >= 1 && month <= 12) {
      baseMonthlyRev[month - 1] += invTotal(i.items);
    }
  });

  directReceipts.forEach((r) => {
    const month = parseInt(r.date.split("-")[1], 10);
    if (!isNaN(month) && month >= 1 && month <= 12) {
      baseMonthlyRev[month - 1] += r.total || 0;
    }
  });

  expenses.forEach((e) => {
    const month = parseInt(e.date.split("-")[1], 10);
    if (!isNaN(month) && month >= 1 && month <= 12) {
      baseMonthlyExp[month - 1] += e.amount || 0;
    }
  });

  // Compile monthly chart data
  const combinedChartData = MN.map((month, idx) => ({
    name: month,
    Revenue: baseMonthlyRev[idx],
    Expenses: baseMonthlyExp[idx],
  }));

  // Order status counts
  const orderCompleted = orders.filter((o) => o.status === "completed").length;
  const orderPending = orders.filter((o) => o.status === "pending").length;
  const orderCancelled = orders.filter((o) => o.status === "cancelled").length;

  const orderStatusData = [
    { name: "Completed", value: orderCompleted, color: "#16a34a" },
    { name: "Pending", value: orderPending, color: "#f59e0b" },
    { name: "Cancelled", value: orderCancelled, color: "#94a3b8" },
  ].filter((d) => d.value > 0);

  const getBadgeClass = (status: string) => {
    switch (status) {
      case "paid":
      case "completed":
        return "bg-emerald-50 text-emerald-700 border border-emerald-200";
      case "pending":
        return "bg-amber-50 text-amber-700 border border-amber-200";
      case "overdue":
        return "bg-rose-50 text-rose-700 border border-rose-200";
      case "cancelled":
        return "bg-slate-100 text-slate-500 border border-slate-200";
      default:
        return "bg-slate-100 text-slate-600 border border-slate-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Counters Grid */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            <TrendingUp size={15} className="text-emerald-600 animate-pulse" />
            <span>Revenue</span>
          </div>
          <div className="text-xl md:text-2xl font-black text-slate-800 mt-2 tracking-tight">
            {fmt(totalRevenue)}
          </div>
          <div className="text-[10px] text-slate-500 font-semibold mt-1.5">
            authoritative cash received
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            <Clock size={15} className="text-amber-500" />
            <span>Pending Orders</span>
          </div>
          <div className="text-xl md:text-2xl font-black text-slate-800 mt-2 tracking-tight">
            {pendingOrders}
          </div>
          <div className="text-[10px] text-slate-500 font-semibold mt-1.5">
            awaiting technical fulfillment
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            <ArrowDownCircle size={15} className="text-rose-500" />
            <span>Expenses</span>
          </div>
          <div className="text-xl md:text-2xl font-black text-slate-800 mt-2 tracking-tight">
            {fmt(totalExpenses)}
          </div>
          <div className="text-[10px] text-slate-500 font-semibold mt-1.5">
            total outgoing ledger
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            <Wallet size={15} className="text-cyan-500" />
            <span>Net Profit</span>
          </div>
          <div
            className={`text-xl md:text-2xl font-black mt-2 tracking-tight ${
              netProfit >= 0 ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {fmt(netProfit)}
          </div>
          <div className="text-[10px] text-slate-500 font-semibold mt-1.5">
            revenue minus expenditures
          </div>
        </div>
      </div>

      {/* Stock warning indicators */}
      {(outOfStockItems.length > 0 || lowStockItems.length > 0) && (
        <div className="space-y-2">
          {outOfStockItems.map((item) => (
            <div
              key={item.id}
              className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2.5 animate-bounce-short"
            >
              <AlertCircle size={16} className="text-rose-600 flex-shrink-0" />
              <span>
                <b>RESTOCK CRITICAL:</b> <i>{item.name}</i> is completely out of stock! Supply chains are blocked.
              </span>
            </div>
          ))}
          {lowStockItems.map((item) => (
            <div
              key={item.id}
              className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2.5"
            >
              <AlertTriangle size={16} className="text-amber-600 flex-shrink-0" />
              <span>
                <b>LOGISTICS WARNING:</b> Stock of <i>{item.name}</i> is low ({item.stock} left, threshold: {item.min}).
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Charts section visual panels */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Income vs Expenses Bar Chart */}
        <div className="lg:col-span-3 bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
          <h3 className="font-extrabold text-xs text-slate-700 tracking-tight uppercase tracking-wider mb-4">
            Revenue vs Expenditure — 2026 YTD
          </h3>
          <div className="h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={combinedChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={10}
                  tickLine={false}
                  tickFormatter={(v) => `$${v.toLocaleString()}`}
                />
                <Tooltip
                  formatter={(value: any) => [`$${parseFloat(value).toLocaleString()}`]}
                  contentStyle={{ background: "#1e293b", color: "#fff", borderRadius: "12px", fontSize: "11px" }}
                />
                <Legend iconSize={10} wrapperStyle={{ fontSize: "11px", pt: 10 }} />
                <Bar dataKey="Revenue" fill="#1a7a4a" name="Cash Inflow" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Expenses" fill="#f43f5e" name="Cash Outflow" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Order Status Doughnut Chart */}
        <div className="lg:col-span-2 bg-white border border-slate-200 p-5 rounded-2xl shadow-sm flex flex-col justify-between">
          <h3 className="font-extrabold text-xs text-slate-700 tracking-tight uppercase tracking-wider mb-4">
            Operational Order Statistics
          </h3>
          <div className="h-56 flex items-center justify-center relative">
            {orderStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={orderStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {orderStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: "11px", borderRadius: "8px" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-slate-400 font-semibold italic">No order records found.</div>
            )}
            <div className="absolute flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-slate-700">{orders.length}</span>
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mt-0.5">
                Total Orders
              </span>
            </div>
          </div>
          {/* Legend list */}
          <div className="flex justify-center gap-4 text-xs mt-3">
            {orderStatusData.map((status) => (
              <div key={status.name} className="flex items-center gap-1.5 text-slate-600 font-bold">
                <span className="w-2.5 h-2.5 rounded-full block" style={{ background: status.color }} />
                <span>{status.name} ({status.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Inventory Mini Table */}
      <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Package size={17} className="text-emerald-700" />
            <h3 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">
              Warehouse Catalog &amp; Levels
            </h3>
          </div>
          <button
            onClick={() => onPageChange("inventory")}
            className="text-xs font-bold text-[#1a7a4a] hover:text-[#115332] flex items-center gap-1 cursor-pointer"
          >
            Review inventory <ArrowRight size={13} />
          </button>
        </div>
        <div className="overflow-x-auto border border-slate-100 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <th className="py-2.5 px-3 font-semibold uppercase tracking-wider">Item name</th>
                <th className="py-2.5 px-3 font-semibold uppercase tracking-wider">Category</th>
                <th className="py-2.5 px-3 font-semibold uppercase tracking-wider">Stock qty</th>
                <th className="py-2.5 px-3 font-semibold uppercase tracking-wider">Safety level</th>
                <th className="py-2.5 px-3 font-semibold uppercase tracking-wider">Unit price</th>
                <th className="py-2.5 px-3 font-semibold uppercase tracking-wider">Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {inventory.slice(0, 5).map((item) => {
                const percentage = Math.min(100, Math.round((item.stock / Math.max(item.min * 2, 1)) * 100));
                const barColorClass =
                  item.stock === 0 ? "bg-rose-500" : item.stock <= item.min ? "bg-amber-500" : "bg-emerald-600";
                const availabilityText =
                  item.stock === 0 ? "Out of Stock" : item.stock <= item.min ? "Low Stock" : "Sufficient";
                const statusBadgeClass =
                  item.stock === 0
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : item.stock <= item.min
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200";

                return (
                  <tr key={item.id} className="hover:bg-slate-50/50">
                    <td className="py-2 px-3 font-bold text-slate-800">{item.name}</td>
                    <td className="py-2 px-3">
                      <span className="bg-cyan-50 border border-cyan-100 text-cyan-800 px-2 py-0.5 rounded-full font-bold">
                        {item.cat}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2">
                        <span>{item.stock}</span>
                        <div className="w-12 bg-slate-100 h-1.5 rounded-full overflow-hidden hidden sm:block">
                          <div className={`h-full ${barColorClass}`} style={{ width: `${percentage}%` }}></div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-slate-400 font-semibold">{item.min}</td>
                    <td className="py-2 px-3 font-semibold text-slate-800">{fmt(item.price)}</td>
                    <td className="py-2 px-3">
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusBadgeClass}`}>
                        {availabilityText}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grid of Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Invoices Table */}
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
              <h3 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">
                Recent Issued Invoices
              </h3>
              <button
                onClick={() => onPageChange("invoices")}
                className="text-[11px] font-bold text-[#1a7a4a] hover:text-[#115332] flex items-center gap-0.5 cursor-pointer"
              >
                View billing <ArrowRight size={12} />
              </button>
            </div>
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-semibold">
                    <th className="py-1 px-2.5">Invoice #</th>
                    <th className="py-1 px-2.5">Customer</th>
                    <th className="py-1 px-2.5">Due date</th>
                    <th className="py-1 px-2.5 text-right">Sum</th>
                    <th className="py-1 px-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  {invoices.filter((i) => i.invoiceType !== "Proforma Invoice").slice(0, 4).map((i) => (
                    <tr key={i.id} className="hover:bg-slate-50/50">
                      <td className="py-2 px-2.5 font-bold text-sky-600">{i.id}</td>
                      <td className="py-2 px-2.5 font-semibold text-slate-700 truncate max-w-[100px]">
                        {i.customer}
                      </td>
                      <td className="py-2 px-2.5 text-slate-400 font-medium">{fmtD(i.due)}</td>
                      <td className="py-2 px-2.5 font-bold text-right text-slate-800">
                        {fmt(invTotal(i.items))}
                      </td>
                      <td className="py-2 px-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${getBadgeClass(i.status)}`}>
                          {i.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Recent Receipts Table */}
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
              <h3 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">
                Recent Issued Receipts
              </h3>
              <button
                onClick={() => onPageChange("receipts")}
                className="text-[11px] font-bold text-[#1a7a4a] hover:text-[#115332] flex items-center gap-0.5 cursor-pointer"
              >
                View deposits <ArrowRight size={12} />
              </button>
            </div>
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-semibold">
                    <th className="py-1 px-2.5">Receipt #</th>
                    <th className="py-1 px-2.5">Customer</th>
                    <th className="py-1 px-2.5">Payment Date</th>
                    <th className="py-1 px-2.5 text-right">Received</th>
                    <th className="py-1 px-2.5 text-center">Gateway</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  {receipts.length > 0 ? (
                    receipts.slice(0, 4).map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/50">
                        <td className="py-2 px-2.5 font-bold text-emerald-600">{r.id}</td>
                        <td className="py-2 px-2.5 font-semibold text-slate-700 truncate max-w-[100px]">
                          {r.customer}
                        </td>
                        <td className="py-2 px-2.5 text-slate-400 font-medium">{fmtD(r.date)}</td>
                        <td className="py-2 px-2.5 font-bold text-right text-emerald-600">
                          {fmt(r.total)}
                        </td>
                        <td className="py-2 px-2.5 text-center">
                          <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase">
                            {r.method}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400 italic font-medium">
                        No receipts issued yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
