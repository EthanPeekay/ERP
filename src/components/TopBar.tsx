import React from "react";
import { Menu, Calendar, RefreshCw } from "lucide-react";

interface TopBarProps {
  pageTitle: string;
  onOpenSidebar: () => void;
  onThemeReset?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function TopBar({ pageTitle, onOpenSidebar, onRefresh, isRefreshing = false }: TopBarProps) {
  const formattedDate = new Date().toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <header className="bg-white border-b border-slate-200 h-14 px-4 flex items-center justify-between sticky top-0 z-30 flex-shrink-0 gap-3">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="lg:hidden w-9 h-9 border border-slate-200 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-50 transition"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="font-extrabold text-slate-800 text-base md:text-lg tracking-tight">
          {pageTitle}
        </h1>
      </div>
      <div className="flex items-center gap-3">
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 text-slate-600 rounded-xl px-3 py-1.5 text-xs font-bold hover:bg-slate-100 disabled:opacity-50 transition shadow-sm cursor-pointer"
            title="Sync latest database changes from other devices"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${isRefreshing ? "animate-spin" : ""}`} />
            <span className="hidden xs:inline">Sync Data</span>
          </button>
        )}
        <div className="hidden sm:flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-500 font-bold shadow-sm">
          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
          <span>{formattedDate}</span>
        </div>
      </div>
    </header>
  );
}
