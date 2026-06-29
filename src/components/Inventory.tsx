import React, { useState } from "react";
import { Package, Search, Plus, Trash2, ShieldAlert, AlertTriangle, AlertCircle } from "lucide-react";
import { InventoryItem } from "../types";
import { fmt } from "../utils";

interface InventoryProps {
  inventory: InventoryItem[];
  onAddItem: (item: Omit<InventoryItem, "id"> & { id?: string }) => void;
  onDeleteItem: (id: string, name: string) => void;
  isAdmin: boolean;
}

export default function Inventory({
  inventory,
  onAddItem,
  onDeleteItem,
  isAdmin,
}: InventoryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"replenish" | "new">("replenish");
  const [selectedItemId, setSelectedItemId] = useState("");
  const [addQty, setAddQty] = useState("");
  const [name, setName] = useState("");
  const [cat, setCat] = useState("Prosthetics");
  const [stock, setStock] = useState("");
  const [min, setMin] = useState("");
  const [price, setPrice] = useState("");

  const totalValue = inventory.reduce((s, i) => s + i.stock * i.price, 0);
  const lowLines = inventory.filter((i) => i.stock > 0 && i.stock <= i.min).length;
  const outLines = inventory.filter((i) => i.stock === 0).length;

  const filteredInventory = inventory.filter((item) =>
    [item.name, item.cat]
      .filter(Boolean)
      .some((prop) => prop.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleOpenModal = () => {
    setIsModalOpen(true);
    if (inventory.length > 0) {
      setActiveTab("replenish");
      setSelectedItemId(inventory[0].id);
    } else {
      setActiveTab("new");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (activeTab === "replenish") {
      const selectedItem = inventory.find((i) => i.id === selectedItemId);
      if (!selectedItem) {
        alert("Please select a valid item from the catalog.");
        return;
      }
      const qtyToAdd = parseInt(addQty);
      if (isNaN(qtyToAdd) || qtyToAdd <= 0) {
        alert("Please specify a valid stock quantity to add.");
        return;
      }

      onAddItem({
        id: selectedItem.id,
        name: selectedItem.name,
        cat: selectedItem.cat,
        stock: selectedItem.stock + qtyToAdd,
        min: selectedItem.min,
        price: selectedItem.price,
      } as any);

      setIsModalOpen(false);
      setAddQty("");
    } else {
      if (!name.trim()) return;

      // Duplicate Check client-side
      const isDuplicate = inventory.some(
        (item) => item.name.trim().toLowerCase() === name.trim().toLowerCase()
      );

      if (isDuplicate) {
        alert(`Duplicate Entry Error: An item named "${name.trim()}" is already in the system. Use the "Replenish Existing Stock" tab to add quantity to it.`);
        return;
      }

      const priceNum = parseFloat(price);
      const stockNum = parseInt(stock);
      const minNum = parseInt(min);

      onAddItem({
        name: name.trim(),
        cat,
        stock: isNaN(stockNum) ? 0 : stockNum,
        min: isNaN(minNum) ? 5 : minNum,
        price: isNaN(priceNum) ? 0 : priceNum,
      });

      setIsModalOpen(false);
      setName("");
      setCat("Prosthetics");
      setStock("");
      setMin("");
      setPrice("");
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Warehouse lines
          </span>
          <span className="text-xl md:text-2xl font-black text-slate-800 tracking-tight leading-none block mt-1">
            {inventory.length}
          </span>
          <span className="text-[9px] text-[#1a7a4a] font-bold block mt-1.5">
            Distinct catalogue models
          </span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Low Stock Alerts
          </span>
          <span className="text-xl md:text-2xl font-black text-amber-600 tracking-tight leading-none block mt-1 animate-pulse">
            {lowLines}
          </span>
          <span className="text-[9px] text-slate-400 font-bold block mt-1.5">
            Awaiting restock cycles
          </span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            完全 Stock-out Lines
          </span>
          <span className="text-xl md:text-2xl font-black text-rose-600 tracking-tight leading-none block mt-1">
            {outLines}
          </span>
          <span className="text-[9px] text-slate-400 font-bold block mt-1.5">
            Urgent procurement needed
          </span>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Asset Value (USD)
          </span>
          <span className="text-xl md:text-2xl font-black text-emerald-600 tracking-tight leading-none block mt-1">
            {fmt(totalValue)}
          </span>
          <span className="text-[9px] text-slate-400 font-bold block mt-1.5">
            Total active stock valuation
          </span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex-1 max-w-md relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search warehouse catalog & items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-white rounded-xl text-slate-800 text-xs focus:outline-none focus:border-emerald-600 transition"
          />
        </div>
        <button
          onClick={handleOpenModal}
          className="bg-[#1a7a4a] text-white hover:bg-[#115332] px-4 py-2 rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Plus size={15} /> Add Stock Item
        </button>
      </div>

      {/* Main Stock Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="text-[#1a7a4a] w-4 h-4" />
            <h3 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">
              Warehouse Catalog Directory
            </h3>
          </div>
          <span className="bg-slate-100 border border-slate-200 text-slate-500 text-[10px] font-bold px-2 py-0.5 rounded-full">
            {filteredInventory.length} Item{filteredInventory.length === 1 ? "" : "s"}
          </span>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                <th className="py-2.5 px-4 uppercase tracking-wider">Product / Item</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Category</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Current Stock</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Min Threshold</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Unit Cost</th>
                <th className="py-2.5 px-4 uppercase tracking-wider">Assets Value</th>
                <th className="py-2.5 px-4 uppercase tracking-wider text-center">Safety status</th>
                <th className="py-2.5 px-4 text-center uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredInventory.map((item) => {
                const percentage = Math.min(100, Math.round((item.stock / Math.max(item.min * 2, 1)) * 100));
                const barColorClass =
                  item.stock === 0 ? "bg-rose-500" : item.stock <= item.min ? "bg-amber-500" : "bg-emerald-600";
                const isOut = item.stock === 0;
                const isLow = !isOut && item.stock <= item.min;

                return (
                  <tr key={item.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-4 font-bold text-slate-800">{item.name}</td>
                    <td className="py-2.5 px-4">
                      <span className="bg-cyan-50 border border-cyan-100 text-cyan-800 px-2 py-0.5 rounded-full font-bold">
                        {item.cat}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold">{item.stock}</span>
                        <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div className={`h-full ${barColorClass}`} style={{ width: `${percentage}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-slate-400 font-semibold">{item.min}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">{fmt(item.price)}</td>
                    <td className="py-2.5 px-4 font-bold text-slate-900">{fmt(item.stock * item.price)}</td>
                    <td className="py-2.5 px-4 text-center">
                      {isOut ? (
                        <span className="bg-rose-50 border border-rose-100 text-rose-700 px-2 py-0.5 rounded-full text-[9px] font-bold">
                          OUT OF STOCK
                        </span>
                      ) : isLow ? (
                        <span className="bg-amber-50 border border-amber-200 text-amber-700 px-2 py-0.5 rounded-full text-[9px] font-bold">
                          LOW STOCK
                        </span>
                      ) : (
                        <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-0.5 rounded-full text-[9px] font-bold">
                          SUFFICIENT
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <button
                        onClick={() => onDeleteItem(item.id, item.name)}
                        disabled={!isAdmin}
                        className={`text-red-500 hover:text-red-700 p-1 rounded hover:bg-rose-50 transition cursor-pointer inline-flex items-center justify-center ${
                          !isAdmin && "opacity-0 pointer-events-none"
                        }`}
                        title="Delete catalogue item (Admin Only)"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredInventory.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-xs text-slate-400 italic">
                    No catalogue items found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile View */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredInventory.map((item) => {
            const isOut = item.stock === 0;
            const isLow = !isOut && item.stock <= item.min;
            const statusLabel = isOut ? "Out of Stock" : isLow ? "Low Stock" : "Sufficient";
            const statusBadgeClass = isOut
              ? "bg-rose-50 text-rose-700 border-rose-150"
              : isLow
              ? "bg-amber-50 text-amber-700 border-amber-150"
              : "bg-emerald-50 text-emerald-700 border-emerald-150";

            return (
              <div key={item.id} className="p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <h4 className="font-extrabold text-xs text-slate-800">{item.name}</h4>
                  <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${statusBadgeClass}`}>
                    {statusLabel}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Category</span>
                    <span className="font-semibold text-slate-700">{item.cat}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Unit cost</span>
                    <span className="font-semibold text-slate-700">{fmt(item.price)}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Available</span>
                    <span className="font-extrabold text-slate-800">
                      {item.stock} <b className="text-[10px] text-slate-400">/ min {item.min}</b>
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Asset value</span>
                    <span className="font-bold text-emerald-600">{fmt(item.stock * item.price)}</span>
                  </div>
                </div>
                {isAdmin && (
                  <div className="flex justify-end pt-2 border-t border-slate-100">
                    <button
                      onClick={() => onDeleteItem(item.id, item.name)}
                      className="text-red-500 hover:text-red-700 font-bold text-xs flex items-center gap-1 px-2.5 py-1 rounded bg-rose-50 border border-red-100 cursor-pointer"
                    >
                      <Trash2 size={12} /> Delete Catalogue Item
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Item Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 animate-in slide-in-from-bottom duration-200">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                <Package size={16} className="text-[#1a7a4a]" />
                <span>Adjust / Update Warehouse Stock</span>
              </h3>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setAddQty("");
                }}
                className="w-7 h-7 border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Tabs Selector */}
            <div className="flex border-b border-slate-150 bg-slate-50/50">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("replenish");
                  if (inventory.length > 0 && !selectedItemId) {
                    setSelectedItemId(inventory[0].id);
                  }
                }}
                className={`flex-1 py-3 text-center text-xs font-bold transition-all border-b-2 ${
                  activeTab === "replenish"
                    ? "border-[#1a7a4a] text-[#1a7a4a] bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50/30"
                }`}
              >
                Replenish Stock
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("new");
                }}
                className={`flex-1 py-3 text-center text-xs font-bold transition-all border-b-2 ${
                  activeTab === "new"
                    ? "border-[#1a7a4a] text-[#1a7a4a] bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50/30"
                }`}
              >
                Register New Item
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
                {activeTab === "replenish" && (
                  <div className="space-y-4">
                    {inventory.length === 0 ? (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-center">
                        <p className="text-xs text-amber-800 font-semibold">
                          No items registered in the catalog yet.
                        </p>
                        <p className="text-[10px] text-slate-500 mt-1">
                          Please switch to the "Register New Item" tab to register your first product.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                            Choose Catalog Product *
                          </label>
                          <select
                            value={selectedItemId}
                            onChange={(e) => setSelectedItemId(e.target.value)}
                            className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none"
                          >
                            {inventory.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name} ({item.cat})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Selected Item Detail Display */}
                        {(() => {
                          const item = inventory.find((i) => i.id === selectedItemId);
                          if (!item) return null;
                          const addNum = parseInt(addQty) || 0;
                          const finalStock = item.stock + addNum;

                          return (
                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                              <h4 className="font-extrabold text-[#1a7a4a] text-[10px] uppercase tracking-wider">
                                Current Catalog Specifications
                              </h4>
                              <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                                <div className="space-y-0.5">
                                  <span className="text-slate-400 font-bold uppercase text-[9px] block">Category</span>
                                  <span className="font-bold text-slate-700">{item.cat}</span>
                                </div>
                                <div className="space-y-0.5">
                                  <span className="text-slate-400 font-bold uppercase text-[9px] block">Unit Price</span>
                                  <span className="font-bold text-slate-700">{fmt(item.price)}</span>
                                </div>
                                <div className="space-y-0.5">
                                  <span className="text-slate-400 font-bold uppercase text-[9px] block">Current Stock</span>
                                  <span className="font-bold text-slate-800">{item.stock} units</span>
                                </div>
                                <div className="space-y-0.5">
                                  <span className="text-slate-400 font-bold uppercase text-[9px] block">Min Threshold</span>
                                  <span className="font-semibold text-slate-500">{item.min} units</span>
                                </div>
                              </div>

                              {addNum > 0 && (
                                <div className="pt-2 border-t border-slate-200 text-[10px] font-bold text-slate-500 flex items-center justify-between">
                                  <span>Replenishment Simulation:</span>
                                  <span className="text-emerald-700">
                                    {item.stock} + {addNum} ➔ {finalStock} total units
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                            Quantity of Stock to Add *
                          </label>
                          <input
                            type="number"
                            min="1"
                            required
                            value={addQty}
                            onChange={(e) => setAddQty(e.target.value)}
                            placeholder="e.g. 25"
                            className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}

                {activeTab === "new" && (
                  <div className="space-y-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                        Item Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Below-knee carbon prosthesis"
                        className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                      />
                      {/* Live Duplicate Warning */}
                      {name.trim() && inventory.some(
                        (i) => i.name.trim().toLowerCase() === name.trim().toLowerCase()
                      ) && (
                        <span className="text-[10px] font-bold text-rose-600 flex items-center gap-1 mt-0.5 animate-pulse">
                          ⚠️ Duplicate Entry warning: A product with this exact name already exists.
                        </span>
                      )}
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
                        <option>Prosthetics</option>
                        <option>Orthotics</option>
                        <option>Mobility aids</option>
                        <option>Components</option>
                        <option>Consumables</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="flex flex-col gap-1 col-span-2">
                        <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                          Unit Price (USD)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          placeholder="0.00"
                          className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                          Initial Qty
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={stock}
                          onChange={(e) => setStock(e.target.value)}
                          placeholder="0"
                          className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                        Safety stock threshold (Min Level)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={min}
                        onChange={(e) => setMin(e.target.value)}
                        placeholder="5"
                        className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex gap-2 flex-row-reverse">
                <button
                  type="submit"
                  disabled={activeTab === "replenish" && inventory.length === 0}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#1a7a4a] hover:bg-[#115332] rounded-xl shadow transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {activeTab === "replenish" ? "Replenish Stock" : "Register Item"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setAddQty("");
                  }}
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
