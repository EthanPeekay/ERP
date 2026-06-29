import React from "react";
import { LayoutDashboard, FileText, ShoppingCart, Package, Menu } from "lucide-react";
import { Role } from "../types";

interface BottomNavProps {
  currentPage: string;
  onPageChange: (page: string) => void;
  allowedPages: string[];
  onOpenSidebar: () => void;
}

export default function BottomNav({
  currentPage,
  onPageChange,
  allowedPages,
  onOpenSidebar,
}: BottomNavProps) {
  const tabs = [
    { id: "dashboard", label: "Home", icon: LayoutDashboard },
    { id: "invoices", label: "Invoices", icon: FileText },
    { id: "orders", label: "Orders", icon: ShoppingCart },
    { id: "inventory", label: "Stock", icon: Package },
  ];

  const allowedTabs = tabs.filter((t) => (allowedPages || []).includes(t.id));

  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 h-14 flex items-center lg:hidden z-30 pb-safe">
      <div className="flex w-full h-full">
        {allowedTabs.map((tab) => {
          const Icon = tab.icon;
          const active = currentPage === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onPageChange(tab.id)}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold ${
                active ? "text-[#1a7a4a]" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          onClick={onOpenSidebar}
          className="flex-1 flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold text-slate-400 hover:text-slate-600"
        >
          <Menu className="w-5 h-5" />
          <span>More</span>
        </button>
      </div>
    </nav>
  );
}
