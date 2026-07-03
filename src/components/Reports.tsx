import React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from "recharts";
import { Invoice, Receipt, Expense } from "../types";
import { fmt, MN } from "../utils";

interface ReportsProps {
  invoices: Invoice[];
  receipts: Receipt[];
  expenses: Expense[];
}

export default function Reports({ invoices, receipts, expenses }: ReportsProps) {
  const generalInvoices = invoices.filter((i) => i.invoiceType !== "Proforma Invoice" && i.status !== "cancelled");
  const directReceipts = receipts.filter((r) => {
    if (!r.invRef) return true;
    const linkedInv = invoices.find((i) => i.id === r.invRef);
    if (linkedInv && linkedInv.invoiceType !== "Proforma Invoice" && linkedInv.status !== "cancelled") {
      return false;
    }
    return true;
  });

  const ytdR = generalInvoices.reduce((s, i) => s + (i.items?.reduce((acc, it) => acc + it.qty * it.price, 0) || 0), 0) + directReceipts.reduce((s, r) => s + r.total, 0);
  const ytdE = expenses.reduce((s, e) => s + e.amount, 0);
  const ytdP = ytdR - ytdE;

  // Compute monthly reports dynamically from real receipts and expenditures
  const monthlyRevenue = Array(12).fill(0);
  const monthlyExpenditure = Array(12).fill(0);

  generalInvoices.forEach((i) => {
    const month = parseInt(i.date.split("-")[1], 10);
    if (!isNaN(month) && month >= 1 && month <= 12) {
      monthlyRevenue[month - 1] += (i.items?.reduce((acc, it) => acc + it.qty * it.price, 0) || 0);
    }
  });

  directReceipts.forEach((r) => {
    const month = parseInt(r.date.split("-")[1], 10);
    if (!isNaN(month) && month >= 1 && month <= 12) {
      monthlyRevenue[month - 1] += r.total;
    }
  });

  expenses.forEach((e) => {
    const month = parseInt(e.date.split("-")[1], 10);
    if (!isNaN(month) && month >= 1 && month <= 12) {
      monthlyExpenditure[month - 1] += e.amount;
    }
  });

  const chartData = MN.map((m, idx) => {
    const rev = monthlyRevenue[idx];
    const exp = monthlyExpenditure[idx];
    return {
      name: m,
      Revenue: rev,
      Expenses: exp,
      "Net Profit": rev - exp,
    };
  });

  // Calculate sorted categories
  const categoriesMap: { [key: string]: number } = {};
  expenses.forEach((e) => {
    categoriesMap[e.cat] = (categoriesMap[e.cat] || 0) + e.amount;
  });

  const barChartData = Object.entries(categoriesMap)
    .map(([cat, amt]) => ({ category: cat, Amount: amt }))
    .sort((a, b) => b.Amount - a.Amount);

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            YTD Cumulative Revenue
          </span>
          <span className="text-xl md:text-2xl font-black text-slate-800 tracking-tight leading-none block mt-1">
            {fmt(ytdR)}
          </span>
          <span className="text-[9px] text-[#1a7a4a] font-bold block mt-1.5">
            Total collections in 2026
          </span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            YTD Cumulative Expenses
          </span>
          <span className="text-xl md:text-2xl font-black text-rose-600 tracking-tight leading-none block mt-1">
            {fmt(ytdE)}
          </span>
          <span className="text-[9px] text-slate-400 font-bold block mt-1.5">
            Total expenditures tracked
          </span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            YTD Operating Margin
          </span>
          <span
            className={`text-xl md:text-2xl font-black tracking-tight leading-none block mt-1 ${
              ytdP >= 0 ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {fmt(ytdP)}
          </span>
          <span className="text-[9px] text-slate-400 font-bold block mt-1.5">
            Total net business profits
          </span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Total Issued Invoices
          </span>
          <span className="text-xl md:text-2xl font-black text-slate-800 tracking-tight leading-none block mt-1">
            {invoices.filter((i) => i.invoiceType !== "Proforma Invoice").length}
          </span>
          <span className="text-[9px] text-slate-400 font-bold block mt-1.5">
            Sales billing operations count
          </span>
        </div>
      </div>

      {/* Line Chart Panel */}
      <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
        <h3 className="font-extrabold text-xs text-slate-700 tracking-tight uppercase tracking-wider mb-4">
          Financial Trends — Monthly Profit &amp; Loss
        </h3>
        <div className="h-72 sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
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
              <Line type="monotone" dataKey="Revenue" stroke="#1a7a4a" strokeWidth={3} activeDot={{ r: 6 }} name="Cash Inflow" />
              <Line type="monotone" dataKey="Expenses" stroke="#f43f5e" strokeWidth={2.5} name="Cash Outflow" />
              <Line type="monotone" dataKey="Net Profit" stroke="#0ea5e9" strokeWidth={2} strokeDasharray="4 4" name="Net Gain/Loss" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Expense Distributions */}
      <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
        <h3 className="font-extrabold text-xs text-slate-700 tracking-tight uppercase tracking-wider mb-4">
          Expenditure Allocation Categories
        </h3>
        <div className="h-64 sm:h-72">
          {barChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData} layout="vertical" margin={{ top: 10, right: 15, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" stroke="#94a3b8" fontSize={10} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <YAxis type="category" dataKey="category" stroke="#94a3b8" fontSize={11} tickLine={false} width={80} />
                <Tooltip
                  formatter={(value: any) => [`$${parseFloat(value).toLocaleString()}`]}
                  contentStyle={{ background: "#1e293b", color: "#fff", borderRadius: "12px", fontSize: "11px" }}
                />
                <Bar dataKey="Amount" fill="#0ea5e9" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-xs text-slate-400 italic font-semibold text-center pt-8">
              No categories spent on yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
