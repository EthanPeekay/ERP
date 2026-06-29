import React, { useState } from "react";
import {
  ShoppingCart,
  Search,
  Plus,
  Trash2,
  Calendar,
  ClipboardCheck,
  TrendingUp,
  Truck,
  Box,
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Clock,
  ExternalLink,
  Users,
  Check
} from "lucide-react";
import { Order, Customer, InventoryItem } from "../types";
import { fmt, fmtD, invTotal } from "../utils";
import { motion, AnimatePresence } from "motion/react";

interface OrdersProps {
  orders: Order[];
  customers: Customer[];
  inventory: InventoryItem[];
  onAddOrder: (order: Omit<Order, "id">) => void;
  onDeleteOrder: (id: string) => void;
  onUpdateOrderStatus: (updated: Order) => void;
  onConvertOrderToInvoice: (order: Order) => void;
  isAdmin: boolean;
}

export default function Orders({
  orders,
  customers,
  inventory,
  onAddOrder,
  onDeleteOrder,
  onUpdateOrderStatus,
  onConvertOrderToInvoice,
  isAdmin,
}: OrdersProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // New Booking Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [custId, setCustId] = useState("");
  const [addr, setAddr] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [status, setStatus] = useState<any>("pending");
  const [payStatus, setPayStatus] = useState<any>("pending");
  const [payMethod, setPayMethod] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<{ invId: string; name: string; qty: number; price: number }[]>([
    { invId: "", name: "", qty: 1, price: 0 },
  ]);

  // Order Parameter Edit / Update Modal
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [updatedStatus, setUpdatedStatus] = useState<any>("pending");
  const [updatedPay, setUpdatedPay] = useState<any>("pending");
  const [updatedMethod, setUpdatedMethod] = useState("");
  const [updatedSchedule, setUpdatedSchedule] = useState("");
  const [updatedCourier, setUpdatedCourier] = useState("");

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) || null;

  // 1. Revenue & Sales Forecasting
  // - Confirmed Booked Revenue (all non-cancelled orders)
  const confirmedNonCancelled = orders.filter((o) => o.status !== "cancelled");
  const confirmedRevenue = confirmedNonCancelled.reduce((sum, o) => sum + invTotal(o.items), 0);

  // - Pending Pipeline value (orders still needing delivery/completion)
  const pendingOrders = confirmedNonCancelled.filter((o) => o.status === "pending" || o.status as any === "processing");
  const pipelineValue = pendingOrders.reduce((sum, o) => sum + invTotal(o.items), 0);

  // - Forecasted Realizable Revenue
  // Weighted calculation: 100% of Completed, 85% of Processing/Pending pipeline
  const completedValue = confirmedNonCancelled
    .filter((o) => o.status === "completed")
    .reduce((sum, o) => sum + invTotal(o.items), 0);
  const forecastedRevenue = completedValue + (pipelineValue * 0.85);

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
      alert("Please add at least one stock item to this order.");
      return;
    }

    const customerObj = customers.find((c) => c.id === custId);
    onAddOrder({
      custId,
      customer: customerObj?.name || "",
      addr,
      date,
      status,
      payStatus,
      payMethod,
      items: activeLines,
      notes,
    });

    setIsModalOpen(false);
    setCustId("");
    setAddr("");
    setDate(new Date().toISOString().split("T")[0]);
    setStatus("pending");
    setPayStatus("pending");
    setPayMethod("");
    setNotes("");
    setItems([{ invId: "", name: "", qty: 1, price: 0 }]);
  };

  const handleApplyOrderStatus = () => {
    if (editingOrder) {
      const updated: Order = {
        ...editingOrder,
        status: updatedStatus,
        payStatus: updatedPay,
        payMethod: updatedMethod,
        deliverySchedule: updatedSchedule,
        courier: updatedCourier,
      };
      onUpdateOrderStatus(updated);
      setEditingOrder(null);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const matchesTab = activeTab === "all" || o.status === activeTab;
    const matchesSearch = [o.id, o.customer, o.deliverySchedule]
      .filter(Boolean)
      .some((prop) => prop!.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  const totalCalculated = items.reduce((s, row) => s + (row.qty || 0) * (row.price || 0), 0);

  const getBadgeClass = (status: string) => {
    switch (status) {
      case "completed":
      case "paid":
        return "bg-emerald-50 text-emerald-700 border-emerald-150 font-bold";
      case "pending":
      case "partial":
      case "processing":
        return "bg-amber-50 text-amber-700 border-amber-150 font-bold";
      case "shipped":
        return "bg-blue-50 text-blue-700 border-blue-150 font-bold";
      case "overdue":
        return "bg-rose-50 text-rose-700 border-rose-150 font-bold";
      case "cancelled":
        return "bg-slate-100 text-slate-500 border-slate-200 font-bold";
      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };

  // Check if an item has enough catalog units reserved
  const checkOrderStockSummary = (ordItems: typeof items) => {
    let warning = false;
    const list = ordItems.map((line) => {
      const dbItem = inventory.find((it) => it.id === line.invId);
      const stockAvailable = dbItem ? dbItem.stock : 0;
      const sufficient = stockAvailable >= line.qty;
      if (!sufficient) warning = true;
      return {
        name: line.name,
        needed: line.qty,
        available: stockAvailable,
        sufficient
      };
    });
    return { list, warning };
  };

  return (
    <div className="space-y-6">
      {/* 🚀 SALES REVENUE & ADVANCED OPERATIONS FORECASTING GRID */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-white to-slate-50/50 p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[10px] font-extrabold uppercase tracking-widest">
              Total Confirmed Pipeline
            </span>
            <TrendingUp size={16} className="text-emerald-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 leading-none">
            {fmt(confirmedRevenue)}
          </div>
          <p className="text-[10px] text-slate-400 font-medium">
            Accumulated confirmed booking operations contracts.
          </p>
        </div>

        <div className="bg-gradient-to-br from-white to-slate-50/50 p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[10px] font-extrabold uppercase tracking-widest">
              Weighted revenue forecast
            </span>
            <TrendingUp size={16} className="text-[#1a7a4a]" />
          </div>
          <div className="text-xl font-extrabold text-[#1a7a4a] leading-none">
            {fmt(forecastedRevenue)}
          </div>
          <p className="text-[10px] text-slate-400 font-medium">
            Calculated as 100% of Completed + 85% of active pipeline.
          </p>
        </div>

        <div className="bg-gradient-to-br from-white to-slate-50/50 p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[10px] font-extrabold uppercase tracking-widest">
              Fulfillment pipeline
            </span>
            <Truck size={16} className="text-sky-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 leading-none">
            {pendingOrders.length} <span className="text-xs font-normal text-slate-400">Active</span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium">
            Orders currently in Pending or Processing stages.
          </p>
        </div>

        <div className="bg-gradient-to-br from-white to-slate-50/50 p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[10px] font-extrabold uppercase tracking-widest">
              Active stock reservations
            </span>
            <Box size={16} className="text-amber-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 leading-none">
            {orders.filter(o => o.status === "pending").length} <span className="text-xs font-normal text-slate-400">Reserved</span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium">
            Protects allocated stock in storage from double-sales.
          </p>
        </div>
      </div>

      {/* 🧭 FILTERING BAR & CONTROLS */}
      <div className="flex gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl overflow-x-auto">
        {["all", "pending", "processing", "shipped", "completed", "cancelled"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer whitespace-nowrap ${
              activeTab === tab
                ? "bg-white text-slate-800 shadow"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* 📋 CENTRAL OPERATIONS INDEX GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* LEFT COLUMN: PRIMARY ORDERS LIST */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden animate-in fade-in duration-200">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="flex-1 max-w-sm relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search orders, clients, schedules..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 border border-slate-200 bg-white rounded-xl text-slate-800 text-xs focus:outline-none focus:border-emerald-600 transition"
              />
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-[#1a7a4a] text-white hover:bg-[#115332] px-4 py-2 rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Plus size={15} /> Raised Sales Order
            </button>
          </div>

          {/* Desktop Table view */}
          <div className="hidden md:block overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                  <th className="py-2.5 px-4 font-bold uppercase tracking-wider">Order Hub</th>
                  <th className="py-2.5 px-4 uppercase tracking-wider">Customer Client</th>
                  <th className="py-2.5 px-4 uppercase tracking-wider">Booking Date</th>
                  <th className="py-2.5 px-4 uppercase tracking-wider">Delivery Target</th>
                  <th className="py-2.5 px-4 uppercase tracking-wider text-right">Sum total</th>
                  <th className="py-2.5 px-4 uppercase tracking-wider text-center">Fulfillment</th>
                  <th className="py-2.5 px-4 uppercase tracking-wider text-center">Billing & Invoicing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredOrders.map((ord) => {
                  const isSelected = selectedOrderId === ord.id;
                  const itemStockCheck = checkOrderStockSummary(ord.items);
                  const isAlreadyInvoiced = ord.notes?.includes("[Invoiced:") || ord.invoiceIdRef;

                  return (
                    <tr
                      key={ord.id}
                      onClick={() => setSelectedOrderId(ord.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? "bg-emerald-50/40 hover:bg-emerald-50/50" : "hover:bg-slate-50/40"
                      }`}
                    >
                      <td className="py-3 px-4 font-extrabold text-emerald-800">
                        <div className="flex items-center gap-1">
                          <span>{ord.id}</span>
                          {itemStockCheck.warning && ord.status !== "completed" && (
                            <AlertTriangle size={13} className="text-red-500" title="Reserved Stock Overload Danger!" />
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-800">
                        {ord.customer}
                      </td>
                      <td className="py-3 px-4 text-slate-400 font-semibold">
                        {fmtD(ord.date)}
                      </td>
                      <td className="py-3 px-4">
                        {ord.deliverySchedule ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#145d38]">
                            <Calendar size={11} /> {fmtD(ord.deliverySchedule)}
                          </span>
                        ) : (
                          <span className="text-slate-350 italic font-medium">Unscheduled</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-extrabold text-right text-slate-900">
                        {fmt(invTotal(ord.items))}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold border capitalize ${getBadgeClass(ord.status)}`}>
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        {isAlreadyInvoiced ? (
                          <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-500 text-[10px] font-black">
                            Invoiced
                          </span>
                        ) : (
                          <button
                            onClick={() => onConvertOrderToInvoice(ord)}
                            className="bg-emerald-50 hover:bg-emerald-100 text-[#1a7a4a] text-[10px] font-bold px-2 py-1 rounded-md border border-emerald-100 shadow-sm transition whitespace-nowrap cursor-pointer"
                          >
                            + Bill Invoice
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-400 italic">
                      No operational sales orders match the active criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile list view */}
          <div className="md:hidden divide-y divide-slate-150">
            {filteredOrders.map((ord) => {
              const isSelected = selectedOrderId === ord.id;
              const hasAlert = checkOrderStockSummary(ord.items).warning && ord.status !== "completed";
              return (
                <div
                  key={ord.id}
                  onClick={() => setSelectedOrderId(ord.id)}
                  className={`p-4 space-y-3 cursor-pointer ${isSelected ? "bg-emerald-50/50" : ""}`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-1">
                      <span className="font-extrabold text-[#1a7a4a] text-xs leading-none">{ord.id}</span>
                      {hasAlert && <AlertTriangle size={12} className="text-red-500" />}
                    </div>
                    <div className="flex gap-1">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold border ${getBadgeClass(ord.status)}`}>
                        {ord.status}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Client CRM</span>
                      <span className="font-bold text-slate-800">{ord.customer}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block font-medium">Schedule Target</span>
                      <span className="font-bold text-slate-700">{ord.deliverySchedule ? fmtD(ord.deliverySchedule) : "Pending Date"}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: FULFILLMENT & INVENTORY COORDINATION DASHBOARD */}
        <div className="lg:col-span-1 space-y-4">
          <AnimatePresence mode="wait">
            {selectedOrder ? (
              <motion.div
                key={selectedOrder.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-5"
              >
                {/* Header */}
                <div className="flex justify-between items-start border-b pb-3 border-slate-100">
                  <div>
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                      Active Order Details
                    </h3>
                    <div className="text-lg font-black text-emerald-800 mt-1">
                      {selectedOrder.id}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 items-end">
                    <button
                      onClick={() => {
                        setEditingOrder(selectedOrder);
                        setUpdatedStatus(selectedOrder.status);
                        setUpdatedPay(selectedOrder.payStatus);
                        setUpdatedMethod(selectedOrder.payMethod || "");
                        setUpdatedSchedule(selectedOrder.deliverySchedule || "");
                        setUpdatedCourier(selectedOrder.courier || "");
                      }}
                      className="px-2.5 py-1 text-[10px] font-bold text-[#145d38] bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 rounded-lg cursor-pointer"
                    >
                      ✏ Coordinate Order
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => {
                          onDeleteOrder(selectedOrder.id);
                          setSelectedOrderId(null);
                        }}
                        className="text-red-500 hover:text-red-700 text-[10px] font-medium"
                      >
                        Remove order record
                      </button>
                    )}
                  </div>
                </div>

                {/* Patient CRM Details */}
                <div className="space-y-1">
                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Client profile & Location</div>
                  <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <Users size={12} className="text-slate-400" />
                    <span>{selectedOrder.customer}</span>
                  </div>
                  {selectedOrder.addr && (
                    <p className="text-[10px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100 leading-normal">
                      {selectedOrder.addr}
                    </p>
                  )}
                </div>

                {/* Real-time Order Tracking (Stepper) */}
                <div className="space-y-3.5 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  <div className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                    <Clock size={11} className="text-emerald-700" />
                    <span>Real-time delivery progress stepper</span>
                  </div>
                  
                  <div className="relative pl-5 space-y-4 text-xs font-semibold">
                    {/* Line behind steps */}
                    <div className="absolute left-[3.5px] top-1.5 bottom-1.5 w-[2px] bg-slate-200" />

                    {/* Step 1 */}
                    <div className="relative flex items-center gap-2">
                      <div className="absolute -left-[20px] w-2.5 h-2.5 rounded-full bg-emerald-600 border-2 border-white shadow-sm" />
                      <div className="text-slate-705">Quote Confirmed & Booked</div>
                    </div>

                    {/* Step 2 */}
                    <div className="relative flex items-center justify-between gap-2">
                      <div className={`absolute -left-[20px] w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm ${
                        checkOrderStockSummary(selectedOrder.items).warning ? "bg-rose-500" : "bg-emerald-600"
                      }`} />
                      <div className="text-slate-705">
                        {checkOrderStockSummary(selectedOrder.items).warning ? "Stock Reservation Overloaded" : "Inventory Reserved"}
                      </div>
                    </div>

                    {/* Step 3 */}
                    <div className="relative flex items-center gap-2">
                      <div className={`absolute -left-[20px] w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm ${
                        ["processing", "shipped", "completed"].includes(selectedOrder.status) ? "bg-emerald-650 bg-emerald-600" : "bg-slate-200"
                      }`} />
                      <div className={["processing", "shipped", "completed"].includes(selectedOrder.status) ? "text-slate-705" : "text-slate-400 font-medium"}>
                        Preparing / Production packing
                      </div>
                    </div>

                    {/* Step 4 */}
                    <div className="relative flex items-center gap-2">
                      <div className={`absolute -left-[20px] w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm ${
                        ["shipped", "completed"].includes(selectedOrder.status) ? "bg-emerald-600" : "bg-slate-200"
                      }`} />
                      <div className={["shipped", "completed"].includes(selectedOrder.status) ? "text-slate-705" : "text-slate-400 font-medium"}>
                        Dispatched / Out with Carrier
                      </div>
                    </div>

                    {/* Step 5 */}
                    <div className="relative flex items-center gap-2">
                      <div className={`absolute -left-[20px] w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm ${
                        selectedOrder.status === "completed" ? "bg-emerald-600" : "bg-slate-200"
                      }`} />
                      <div className={selectedOrder.status === "completed" ? "text-slate-705" : "text-slate-400 font-medium"}>
                        Safely Delivered
                      </div>
                    </div>
                  </div>
                </div>

                {/* Inventory Reservations Check */}
                <div className="space-y-2">
                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                    Operational inventory check
                  </div>
                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden bg-slate-50/50 p-2.5 space-y-2">
                    {checkOrderStockSummary(selectedOrder.items).list.map((item, id) => (
                      <div key={id} className="flex justify-between items-center text-xs py-1">
                        <div>
                          <p className="font-bold text-slate-800">{item.name}</p>
                          <p className="text-[9px] text-slate-400">Reserved: {item.needed} units</p>
                        </div>
                        <div>
                          {item.sufficient ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">
                              <Check size={11} /> Stock Secured
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-700 bg-red-50 px-1.5 py-0.5 rounded border border-red-100">
                              <AlertTriangle size={11} /> Gap: Need {item.needed - item.available}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Invoicing Integration */}
                <div className="border-t border-slate-100 pt-3 flex justify-between items-center bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                  <div className="text-xs">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block leading-none">Billing Status</span>
                    <span className="font-bold text-slate-800 mt-1 block">
                      {selectedOrder.notes?.includes("[Invoiced:") ? "Invoiced Commercial Sale" : "Awaiting sales billing Invoice"}
                    </span>
                  </div>
                  {selectedOrder.notes?.includes("[Invoiced:") ? (
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-600 font-extrabold text-[10px] rounded border border-slate-200">
                      Completed
                    </span>
                  ) : (
                    <button
                      onClick={() => onConvertOrderToInvoice(selectedOrder)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#1a7a4a] hover:bg-[#115332] text-white text-[11px] font-bold rounded-xl shadow cursor-pointer transition"
                    >
                      <FileCheck2 size={12} /> Convert to Invoice
                    </button>
                  )}
                </div>

                {/* Delivery Notes */}
                {selectedOrder.notes && (
                  <div className="space-y-1">
                    <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Booking logs</div>
                    <p className="text-[10px] text-slate-600 bg-slate-50 p-2.5 rounded-lg italic">
                      "{selectedOrder.notes}"
                    </p>
                  </div>
                )}
              </motion.div>
            ) : (
              <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-8 text-center text-slate-400 text-xs italic space-y-2">
                <ShoppingCart className="mx-auto text-slate-300 w-10 h-10" />
                <p>Select a Sales Order from the operations list to launch the Fulfillment, Reservations & Delivery scheduling panel.</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ✏ COORDINATOR / PARAMETERS UPDATE DIALOG */}
      {editingOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm border border-slate-200 overflow-hidden shadow-2xl p-5 space-y-4">
            <h3 className="font-extrabold text-sm text-slate-800 border-b pb-2 uppercase tracking-wider flex items-center gap-1.5">
              <Truck size={16} className="text-[#1a7a4a]" />
              <span>Fulfillment & Delivery Coordinator</span>
            </h3>
            
            <div className="space-y-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                  Fulfillment Progress
                </label>
                <select
                  value={updatedStatus}
                  onChange={(e) => setUpdatedStatus(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none"
                >
                  <option value="pending">Pending fulfillment</option>
                  <option value="processing">Processing & Packing</option>
                  <option value="shipped">Shipped / Dispatched</option>
                  <option value="completed">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                  Target Delivery Date
                </label>
                <input
                  type="date"
                  value={updatedSchedule}
                  onChange={(e) => setUpdatedSchedule(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                  Courier / Cargo Carrier
                </label>
                <input
                  type="text"
                  placeholder="e.g. Courier Cargo service tracking ID..."
                  value={updatedCourier}
                  onChange={(e) => setUpdatedCourier(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                  Payment Status expectation
                </label>
                <select
                  value={updatedPay}
                  onChange={(e) => setUpdatedPay(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none"
                >
                  <option value="pending">Pending Payment</option>
                  <option value="paid">Cleared / Fully Paid</option>
                  <option value="overdue">Overdue</option>
                  <option value="partial">Partial Payment received</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                  Payment channel
                </label>
                <select
                  value={updatedMethod}
                  onChange={(e) => setUpdatedMethod(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none"
                >
                  <option value="">— Select payment category —</option>
                  <option>Cash</option>
                  <option>Bank transfer</option>
                  <option>Mobile money</option>
                  <option>Card</option>
                  <option>Cheque</option>
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyOrderStatus}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#1a7a4a] hover:bg-[#115332] rounded-xl shadow transition cursor-pointer"
                >
                  Commit Updates
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🚀 ADD SALES ORDER BOOKING MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden border border-slate-200 animate-in slide-in-from-bottom duration-250">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                <ShoppingCart size={16} className="text-[#1a7a4a]" />
                <span>Book New Operational Sales Order Contract</span>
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
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Customer profile *
                    </label>
                    <select
                      required
                      value={custId}
                      onChange={(e) => handleCustomerChange(e.target.value)}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none"
                    >
                      <option value="">— Select customer profile —</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Delivery Address location
                    </label>
                    <input
                      type="text"
                      value={addr}
                      onChange={(e) => setAddr(e.target.value)}
                      placeholder="Shipping location..."
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-850 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Booking Date
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-805 text-xs focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Progress status
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none"
                    >
                      <option value="pending">Pending</option>
                      <option value="processing">Processing & Packing</option>
                      <option value="shipped">Shipped</option>
                      <option value="completed">Delivered</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Payment expectations
                    </label>
                    <select
                      value={payStatus}
                      onChange={(e) => setPayStatus(e.target.value as any)}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none"
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="overdue">Overdue</option>
                      <option value="partial">Partial</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Payment Account Group
                    </label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value)}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-805 text-xs focus:outline-none"
                    >
                      <option value="">— Select method —</option>
                      <option>Cash</option>
                      <option>Bank transfer</option>
                      <option>Mobile money</option>
                      <option>Card</option>
                      <option>Cheque</option>
                    </select>
                  </div>

                  {/* Stock selections items row dynamic */}
                  <div className="sm:col-span-2 pt-2 border-t border-slate-100 space-y-2">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                      Select catalog stock clinical items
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
                              .map((it) => (
                                <option key={it.id} value={it.id}>
                                  {it.name} — [Stock: {it.stock} units available]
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

                  <div className="sm:col-span-2 pt-2 border-t border-slate-100 flex items-center justify-between text-right">
                    <span className="text-xs font-bold text-slate-400">ORDER TOTAL VALUE:</span>
                    <span className="text-lg font-black text-[#1a7a4a]">{fmt(totalCalculated)}</span>
                  </div>

                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Operational booking notes & schedules
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Schedule delivery target..."
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex gap-2 flex-row-reverse">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#1a7a4a] hover:bg-[#115332] rounded-xl shadow transition cursor-pointer"
                >
                  Save Booking Order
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
