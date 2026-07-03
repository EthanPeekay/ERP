import React, { useState } from "react";
import { BookOpen, Printer, CheckCircle } from "lucide-react";
import { Invoice, Receipt, Expense } from "../types";
import { fmt, fmtD, MNF, MEDAWA, LOGO_URL } from "../utils";

interface AccountsProps {
  invoices: Invoice[];
  receipts: Receipt[];
  expenses: Expense[];
}

export default function Accounts({ invoices, receipts, expenses }: AccountsProps) {
  const [selectedMonth, setSelectedMonth] = useState("6"); // June default matching current date
  const [detailLevel, setDetailLevel] = useState<"summary" | "standard" | "detailed">("standard");

  const isAnnual = selectedMonth === "all";

  // Filter lists based on selected account period
  const filterByPeriod = (dateStr: string) => {
    if (isAnnual) return dateStr.startsWith("2026");
    const mStr = String(selectedMonth).padStart(2, "0");
    return dateStr.startsWith(`2026-${mStr}`);
  };

  const periodGeneralInvoices = invoices.filter((i) => i.invoiceType !== "Proforma Invoice" && i.status !== "cancelled" && filterByPeriod(i.date));
  const periodDirectReceipts = receipts.filter((r) => {
    if (!filterByPeriod(r.date)) return false;
    if (!r.invRef) return true;
    const linkedInv = invoices.find((i) => i.id === r.invRef);
    if (linkedInv && linkedInv.invoiceType !== "Proforma Invoice" && linkedInv.status !== "cancelled") {
      return false;
    }
    return true;
  });

  const periodExpenses = expenses.filter((e) => filterByPeriod(e.date));

  const totalIncome = periodGeneralInvoices.reduce((s, i) => s + (i.items?.reduce((acc, it) => acc + it.qty * it.price, 0) || 0), 0) + periodDirectReceipts.reduce((s, r) => s + r.total, 0);
  const totalExpenditure = periodExpenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = totalIncome - totalExpenditure;

  const periodLabel = isAnnual ? "Annual — 2026 Fiscal Year" : `${MNF[parseInt(selectedMonth) - 1]} 2026`;

  // Aggregate expenses by category
  const expensesByCategory: { [key: string]: number } = {};
  periodExpenses.forEach((e) => {
    expensesByCategory[e.cat] = (expensesByCategory[e.cat] || 0) + e.amount;
  });

  const triggerPrint = () => {
    const printContent = document.getElementById("accounts-print-section")?.innerHTML;
    if (!printContent) return;

    const win = window.open("", "_blank", "width=850,height=960");
    if (!win) {
      alert("Please allow popups to export formal PDF statements.");
      return;
    }

    win.document.write(`
      <html>
        <head>
          <title>MedAwa ERP — Books Of Accounts</title>
          <style>
            body { font-family: 'Segoe UI', system-ui, sans-serif; font-size: 13px; color: #1e293b; padding: 40px; background: #fff; }
            h2 { font-size: 20px; font-weight: 800; color: #1e293b; }
            p { font-size: 11px; color: #64748b; margin-top: 4px; }
            .header-bar { border-bottom: 3px solid #1a7a4a; padding-bottom: 14px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
            .section-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .07em; color: #1a7a4a; margin-top: 24px; margin-bottom: 8px; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            td { padding: 9px 12px; border-bottom: 1px solid #f1f5f9; }
            td.amount { text-align: right; font-weight: 700; width: 150px; font-variant-numeric: tabular-nums; }
            .total-row { font-weight: 800; background: #f8fafc; border-top: 2px solid #e2e8f0; border-bottom: 2px solid #e2e8f0; }
            .total-row td { padding: 12px; }
            .profit-row { color: #16a34a; font-size: 14px; font-weight: 800; }
            .loss-row { color: #dc2626; font-size: 14px; font-weight: 800; }
            .footer-info { font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 12px; margin-top: 30px; }
            img { max-height: 54px; width: auto; margin-right: 14px; }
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
      {/* Account Toolbar Controls */}
      <div className="flex flex-col sm:flex-row flex-wrap gap-3 items-start sm:items-center justify-between bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Month selector dropdown */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Accounting Period</span>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none transition"
            >
              <option value="all">Annual — 2026 Statement</option>
              <option value="1">January</option>
              <option value="2">February</option>
              <option value="3">March</option>
              <option value="4">April</option>
              <option value="5">May</option>
              <option value="6">June</option>
              <option value="7">July</option>
              <option value="8">August</option>
              <option value="9">September</option>
              <option value="10">October</option>
              <option value="11">November</option>
              <option value="12">December</option>
            </select>
          </div>

          {/* Specificity Level Toggle Selector */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Statement Specificity / Detail Level</span>
            <div className="flex bg-slate-100 p-1 rounded-xl items-center border border-slate-200">
              <button
                type="button"
                onClick={() => setDetailLevel("summary")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  detailLevel === "summary"
                    ? "bg-white text-[#1a7a4a] shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
                title="Only parent total and accounting summaries"
              >
                <span>Summary</span>
              </button>
              <button
                type="button"
                onClick={() => setDetailLevel("standard")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  detailLevel === "standard"
                    ? "bg-white text-[#1a7a4a] shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
                title="Regular view showing transactions totals and details"
              >
                <span>Standard</span>
              </button>
              <button
                type="button"
                onClick={() => setDetailLevel("detailed")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  detailLevel === "detailed"
                    ? "bg-white text-[#1a7a4a] shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
                title="Ultimate granular table listing individual invoice/receipt items and specific expenditure entries"
              >
                <span>Granular Details</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
          <button
            onClick={triggerPrint}
            className="bg-slate-800 text-white hover:bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl text-xs font-bold shadow flex items-center gap-1.5 transition cursor-pointer w-full sm:w-auto justify-center"
          >
            <Printer size={14} /> Print / Export PDF
          </button>
        </div>
      </div>

      {/* Account Statement Visual Sheet Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-md p-6 sm:p-8 max-w-3xl mx-auto overflow-hidden">
        {/* Render wrapper of print data */}
        <div id="accounts-print-section">
          {/* Header */}
          <div className="border-b-4 border-emerald-700 pb-4 mb-6 flex flex-col sm:flex-row items-center justify-between text-center sm:text-left gap-4">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <img src={LOGO_URL} alt="Brand Logo" className="h-14 w-auto flex-shrink-0" />
              <div>
                <h2 className="font-extrabold text-[#1a7a4a] text-lg tracking-tight leading-tight">
                  {MEDAWA.name}
                </h2>
                <p className="text-[10px] text-slate-500 font-semibold">{MEDAWA.tagline}</p>
                <p className="text-[9px] text-slate-400 mt-0.5 leading-relaxed">
                  {MEDAWA.address}
                </p>
                <p className="text-[9px] text-slate-400">
                  📞 {MEDAWA.tel} | 📱 {MEDAWA.mobile} | ✉️ {MEDAWA.email}
                </p>
              </div>
            </div>
            <div className="sm:text-right flex flex-col justify-center">
              <span className="text-xl font-black text-slate-800 tracking-wider">STATEMENT</span>
              <span className="bg-emerald-50 border border-emerald-100 text-[#1a7a4a] px-3 py-1 rounded-full text-xs font-extrabold uppercase mt-2 mx-auto sm:ml-auto">
                {periodLabel}
              </span>
            </div>
          </div>

          {/* Income statement section */}
          <div className="mb-6">
            <h3 className="text-emerald-700 font-extrabold text-[#1a7a4a] text-xs uppercase tracking-wider pb-1.5 border-b border-slate-200 mb-2">
              Income Statement (Cash Basis)
            </h3>
            <table className="w-full text-xs text-left">
              <tbody className="divide-y divide-slate-100 text-slate-600">
                <tr>
                  <td className="py-2.5 font-bold text-slate-700">Sales Revenue — Prosthetics, Orthotics &amp; Support Fittings</td>
                  <td className="py-2.5 text-right font-black text-slate-900 tabular-nums">
                    {fmt(totalIncome)}
                  </td>
                </tr>

                {/* 1. SUMMARY LEVEL: LEDGER ROWS HIDDEN */}
                {detailLevel === "summary" && (
                  <tr>
                    <td className="py-2 pl-6 text-slate-400 italic">
                      Individual sales ledger rows hidden in summary view ({periodGeneralInvoices.length + periodDirectReceipts.length} total income entries)
                    </td>
                    <td className="py-2 text-right text-slate-400 font-medium">—</td>
                  </tr>
                )}

                {/* 2. STANDARD LEVEL: BASIC TRANSACTION LIST */}
                {detailLevel === "standard" && (
                  <>
                    {periodGeneralInvoices.map((inv) => (
                      <tr key={`inv-${inv.id}`}>
                        <td className="py-1.5 pl-6 text-slate-400 font-medium animate-fade-in">
                          ↳ Invoice {inv.id}: {inv.customer} (General Invoice)
                        </td>
                        <td className="py-1.5 text-right text-slate-500 font-medium tabular-nums">
                          {fmt(inv.items?.reduce((acc, it) => acc + it.qty * it.price, 0) || 0)}
                        </td>
                      </tr>
                    ))}
                    {periodDirectReceipts.map((r) => (
                      <tr key={`rec-${r.id}`}>
                        <td className="py-1.5 pl-6 text-slate-400 font-medium animate-fade-in">
                          ↳ Receipt {r.id}: {r.customer} ({r.method})
                        </td>
                        <td className="py-1.5 text-right text-slate-500 font-medium tabular-nums">
                          {fmt(r.total)}
                        </td>
                      </tr>
                    ))}
                  </>
                )}

                {/* 3. GRANULAR DETAILS LEVEL: ITEM LEVEL BREAKDOWNS */}
                {detailLevel === "detailed" && (
                  <>
                    {periodGeneralInvoices.map((inv) => (
                      <React.Fragment key={`inv-${inv.id}`}>
                        <tr className="bg-emerald-50/20">
                          <td className="py-2 pl-6 font-bold text-slate-800">
                            ↳ Invoice {inv.id} ({fmtD(inv.date)}) — {inv.customer} <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded ml-1 font-bold">General Invoice</span>
                          </td>
                          <td className="py-2 text-right text-slate-800 font-extrabold tabular-nums">
                            {fmt(inv.items?.reduce((acc, it) => acc + it.qty * it.price, 0) || 0)}
                          </td>
                        </tr>
                        {inv.items && inv.items.length > 0 && inv.items.map((item, idx) => (
                          <tr key={`${inv.id}-item-${idx}`} className="text-[10px] text-slate-500 bg-white">
                            <td className="py-1 pl-12 text-slate-500 font-medium">
                              • {item.name || "Item"} (Qty: {item.qty} × {fmt(item.price)})
                            </td>
                            <td className="py-1 text-right text-slate-400 tabular-nums pr-2">
                              {fmt(item.qty * item.price)}
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    ))}
                    {periodDirectReceipts.map((r) => (
                      <React.Fragment key={`rec-${r.id}`}>
                        <tr className="bg-emerald-50/20">
                          <td className="py-2 pl-6 font-bold text-slate-800">
                            ↳ Receipt {r.id} ({fmtD(r.date)}) — {r.customer} <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded ml-1 font-bold">{r.method}</span>
                          </td>
                          <td className="py-2 text-right text-slate-800 font-extrabold tabular-nums">
                            {fmt(r.total)}
                          </td>
                        </tr>
                        {r.items && r.items.length > 0 ? (
                          r.items.map((item, idx) => (
                            <tr key={`${r.id}-item-${idx}`} className="text-[10px] text-slate-500 bg-white">
                              <td className="py-1 pl-12 text-slate-500 font-medium">
                                • {item.name || "Custom Orthotic Item"} (Qty: {item.qty} × {fmt(item.price)})
                              </td>
                              <td className="py-1 text-right text-slate-400 tabular-nums pr-2">
                                {fmt(item.qty * item.price)}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr className="text-[10px] text-slate-500 bg-white">
                            <td className="py-1 pl-12 text-slate-400 italic" colSpan={2}>
                              No items explicitly itemized inside receipt
                            </td>
                          </tr>
                        )}
                        {r.notes && (
                          <tr className="text-[10px] text-slate-400 italic bg-white">
                            <td className="py-1.5 pl-12 pb-2" colSpan={2}>
                              Memo / Note: {r.notes}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </>
                )}

                {(periodGeneralInvoices.length + periodDirectReceipts.length) === 0 && detailLevel !== "summary" && (
                  <tr>
                    <td className="py-2 pl-6 text-slate-400 italic">
                      No income recorded this period.
                    </td>
                    <td className="py-2 text-right text-slate-400 font-medium">—</td>
                  </tr>
                )}
                <tr className="bg-slate-50 font-extrabold border-t border-b border-slate-200 text-slate-800">
                  <td className="py-2.5 px-3">Total Income Inflow</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{fmt(totalIncome)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Expenditure section */}
          <div className="mb-6">
            <h3 className="text-emerald-700 font-extrabold text-[#1a7a4a] text-xs uppercase tracking-wider pb-1.5 border-b border-slate-200 mb-2">
              Expenditure Ledgers
            </h3>
            <table className="w-full text-xs text-left">
              <tbody className="divide-y divide-slate-100 text-slate-600">
                {/* 1. SUMMARY / STANDARD LEVEL: GENERAL GROUPING */}
                {(detailLevel === "summary" || detailLevel === "standard") &&
                  Object.entries(expensesByCategory).map(([cat, amt]) => (
                    <tr key={cat}>
                      <td className="py-2 px-6 font-semibold text-slate-600 capitalize">{cat}</td>
                      <td className="py-2 text-right font-medium text-slate-500 tabular-nums">{fmt(amt)}</td>
                    </tr>
                  ))
                }

                {/* 2. GRANULAR DETAILS LEVEL: ITEM LEVEL BREAKDOWNS OF DECLARATIONS */}
                {detailLevel === "detailed" &&
                  Object.entries(expensesByCategory).map(([cat, categoryTotal]) => {
                    const itemsInCat = periodExpenses.filter((e) => e.cat === cat);
                    return (
                      <React.Fragment key={cat}>
                        <tr className="bg-slate-50/40">
                          <td className="py-2 pl-6 font-bold text-slate-800 capitalize">
                            General Category Ledger: {cat}
                          </td>
                          <td className="py-2 text-right font-extrabold text-slate-900 tabular-nums">
                            {fmt(categoryTotal)}
                          </td>
                        </tr>
                        {itemsInCat.map((item) => (
                          <tr key={item.id} className="text-[10px] text-slate-500 bg-white">
                            <td className="py-1.5 pl-12 text-slate-500 font-medium">
                              ↳ <span className="text-[9px] text-[#1a7a4a] font-bold">{fmtD(item.date)}</span> — {item.desc || "Operational expenditure item"} 
                              {item.paidby && <span className="text-[10px] text-slate-400"> (Paid by: {item.paidby})</span>}
                            </td>
                            <td className="py-1.5 text-right font-medium text-slate-400 tabular-nums pr-2">
                              {fmt(item.amount)}
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    );
                  })
                }

                {periodExpenses.length === 0 && (
                  <tr>
                    <td className="py-2 px-6 text-slate-400 italic">No business expenses reported.</td>
                    <td className="py-2 text-right text-slate-400 font-medium">—</td>
                  </tr>
                )}
                <tr className="bg-slate-50 font-extrabold border-t border-b border-slate-200 text-slate-800">
                  <td className="py-2.5 px-3">Total Operational Expenditure</td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-rose-600">({fmt(totalExpenditure)})</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Net summary sheet */}
          <div className="mb-4">
            <h3 className="text-emerald-700 font-extrabold text-[#1a7a4a] text-xs uppercase tracking-wider pb-1.5 border-b border-slate-200 mb-2">
              Operational Net Profit &amp; Loss
            </h3>
            <table className="w-full text-xs text-left">
              <tbody className="text-slate-700">
                <tr>
                  <td className="py-2 font-medium">Authoritative Revenue Collected</td>
                  <td className="py-2 text-right font-bold text-slate-800 tabular-nums">{fmt(totalIncome)}</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium">Operational Expenditure Log</td>
                  <td className="py-2 text-right font-bold text-rose-600 tabular-nums">({fmt(totalExpenditure)})</td>
                </tr>
                
                {/* Granular Audit figures under Net Profit and loss */}
                {detailLevel === "detailed" && (
                  <>
                    <tr className="text-[10px] text-slate-400">
                      <td className="py-1 pl-4">Validated Cash Inflow Audits</td>
                      <td className="py-1 text-right tabular-nums">{periodReceipts.length} entries registered</td>
                    </tr>
                    <tr className="text-[10px] text-slate-400">
                      <td className="py-1 pl-4">Declared Procurement Bills Outflow</td>
                      <td className="py-1 text-right tabular-nums">{periodExpenses.length} receipts tracked</td>
                    </tr>
                  </>
                )}

                <tr
                  className={`border-t-2 border-b-2 border-slate-800 font-black text-sm ${
                    netProfit >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                  }`}
                >
                  <td className="py-3 px-3 uppercase tracking-wider">
                    {netProfit >= 0 ? "Net Profit" : "Net Fiscal Loss"}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums">
                    {netProfit >= 0 ? fmt(netProfit) : `(${fmt(Math.abs(netProfit))})`}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Footer note */}
          <div className="text-center border-t border-slate-200 pt-3 text-[10px] text-slate-400 font-bold space-y-1 mt-8">
            <div>Confidential Operating Statement · MedAwa International ERP</div>
            <div className="text-[9px] font-medium tracking-wide">
              Document generated on {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })}.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
