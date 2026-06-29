import React from "react";
import {
  LayoutDashboard,
  FileText,
  ShoppingCart,
  Users,
  Receipt,
  CreditCard,
  BookOpen,
  Package,
  BarChart3,
  Settings,
  LogOut,
  ChevronRight,
  ShieldCheck,
  ClipboardList
} from "lucide-react";
import { Role } from "../types";
import { LOGO_URL } from "../utils";

interface SidebarProps {
  currentPage: string;
  onPageChange: (page: string) => void;
  user: {
    label: string;
    role: Role;
    allowedPages: string[];
  } | null;
  onLogout: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({
  currentPage,
  onPageChange,
  user,
  onLogout,
  isOpen,
  onClose,
}: SidebarProps) {
  if (!user) return null;

  const menuItems = [
    { id: "dashboard", label: "Dashboard", category: "Overview", icon: LayoutDashboard },
    { id: "receipts", label: "Receipts", category: "Sales", icon: Receipt },
    { id: "invoices", label: "Invoices", category: "Sales", icon: FileText },
    { id: "quotations", label: "Quotations", category: "Sales", icon: ClipboardList },
    { id: "customers", label: "Customers", category: "Sales", icon: Users },
    { id: "orders", label: "Orders", category: "Sales", icon: ShoppingCart },
    { id: "expenditures", label: "Expenditures", category: "Finance", icon: CreditCard },
    { id: "accounts", label: "Books of Accounts", category: "Finance", icon: BookOpen },
    { id: "inventory", label: "Inventory", category: "Operations", icon: Package },
    { id: "reports", label: "Reports", category: "Operations", icon: BarChart3 },
    { id: "settings", label: "Settings", category: "Configuration", icon: Settings },
    { id: "logs", label: "Audit Logs", category: "Configuration", icon: ShieldCheck },
  ];

  const allowedItems = menuItems.filter((item) => (user.allowedPages || []).includes(item.id));

  // Group by category
  const categories: { [key: string]: typeof menuItems } = {};
  allowedItems.forEach((item) => {
    if (!categories[item.category]) categories[item.category] = [];
    categories[item.category].push(item);
  });

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar navigation */}
      <aside
        className={`fixed inset-y-0 left-0 bg-[#1a7a4a] text-emerald-50 w-60 z-50 flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static flex-shrink-0 border-r border-[#155e38] ${
          isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {/* Brand header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-white p-1 rounded-xl shadow-sm flex items-center justify-center shrink-0 w-11 h-11 border border-emerald-100">
              <img src={LOGO_URL} alt="Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="font-extrabold text-[#ffffff] text-sm tracking-tight leading-none block">
                MedAwa ERP
              </span>
              <span className="text-[10px] text-emerald-200/60 font-semibold block mt-1">
                Operations Suite
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1 bg-white/10 text-white hover:bg-white/20 rounded-lg transition"
          >
            ✕
          </button>
        </div>

        {/* Scrollable menu items */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          {Object.entries(categories).map(([category, items]) => (
            <div key={category} className="space-y-1">
              <span className="px-2 text-[10px] font-extrabold uppercase tracking-widest text-[#a8e8c1] block pb-1 opacity-70">
                {category}
              </span>
              {items.map((item) => {
                const Icon = item.icon;
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onPageChange(item.id);
                      onClose();
                    }}
                    className={`w-full text-left flex items-center justify-between py-2 px-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                      active
                        ? "bg-white/15 text-white shadow-inner font-bold border-l-4 border-[#7ee8a2]"
                        : "hover:bg-white/5 text-[#dcfce7] hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${active ? "text-[#7ee8a2]" : "text-emerald-100"}`} />
                      <span>{item.label}</span>
                    </div>
                    {active && <ChevronRight className="w-3.5 h-3.5 opacity-80" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* User profile footer */}
        <div className="p-4 border-t border-white/10 mt-auto bg-[#145d38]/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center font-extrabold text-xs shadow-inner">
              {getInitials(user.label)}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs text-white truncate">{user.label}</div>
              <div className="text-[10px] text-emerald-200/70 font-semibold capitalize tracking-wide mt-0.5">
                {user.role}
              </div>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="w-full mt-3 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold bg-[#ffffff1a] text-emerald-100 hover:text-white hover:bg-white/20 rounded-lg transition"
          >
            <LogOut size={13} /> Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
