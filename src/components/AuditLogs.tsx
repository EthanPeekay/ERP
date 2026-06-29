import React, { useState, useEffect } from "react";
import { 
  ShieldCheck, 
  Search, 
  Trash2, 
  Download, 
  RefreshCw, 
  Clock, 
  User, 
  Tag, 
  Filter,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Info
} from "lucide-react";
import { AuditLog, Role } from "../types";
import { apiFetch } from "../utils";

const fetch = apiFetch;

interface AuditLogsProps {
  currentUser: { key: string; label: string; role: Role } | null;
  onToast: (msg: string, success?: boolean) => void;
}

export default function AuditLogs({ currentUser, onToast }: AuditLogsProps) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState<string>("all");
  const [selectedActionType, setSelectedActionType] = useState<string>("all");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/logs");
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      } else {
        onToast("Failed to fetch system audit logs", false);
      }
    } catch (err) {
      onToast("Unable to connect to ERP server to load logs", false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleClearLogs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmPassword !== "medawa2024") {
      onToast("Unauthorized. Incorrect admin verification password.", false);
      return;
    }

    try {
      const res = await fetch("/api/logs/clear", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-username": currentUser?.key || "admin",
          "x-user-role": currentUser?.role || "admin",
        }
      });
      if (res.ok) {
        onToast("System audit logs cleared successfully!");
        setLogs([]);
        setConfirmClearOpen(false);
        setConfirmPassword("");
      } else {
        onToast("Failed to clear logs", false);
      }
    } catch (err) {
      onToast("Error clearing logs", false);
    }
  };

  // Export logs to CSV
  const handleExportCSV = () => {
    if (logs.length === 0) {
      onToast("No audit logs available for export.", false);
      return;
    }

    const headers = ["ID", "Timestamp", "User", "Role", "Action Type", "Details"];
    const rows = logs.map(l => [
      l.id,
      new Date(l.timestamp).toLocaleString(),
      l.username,
      l.role,
      l.action,
      l.details.replace(/"/g, '""') // Escape double quotes
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => `"${e.join('","')}"`)].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `medawa_erp_audit_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onToast("Audit log exported as CSV sheets successfully.");
  };

  // Get matching badge style for roles
  const getRoleBadgeStyle = (role: string) => {
    switch (role.toLowerCase()) {
      case "admin":
        return "bg-rose-50 text-rose-700 border-rose-200/50";
      case "finance":
        return "bg-blue-50 text-blue-700 border-blue-200/50";
      case "clinic":
        return "bg-emerald-50 text-emerald-700 border-emerald-200/50";
      case "inventory":
        return "bg-amber-50 text-amber-700 border-amber-200/50";
      default:
        return "bg-slate-50 text-slate-600 border-slate-200/50";
    }
  };

  // Get matching badge style for action types
  const getActionBadgeStyle = (action: string) => {
    const act = action.toLowerCase();
    if (act.includes("login") && !act.includes("failed")) {
      return "bg-emerald-100 text-emerald-800";
    }
    if (act.includes("failed")) {
      return "bg-rose-100 text-rose-800";
    }
    if (act.includes("delete") || act.includes("void")) {
      return "bg-red-50 text-red-600 border-red-200";
    }
    if (act.includes("create") || act.includes("raised")) {
      return "bg-teal-50 text-teal-700 border-teal-200";
    }
    if (act.includes("update") || act.includes("edit")) {
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    }
    return "bg-slate-100 text-slate-800";
  };

  // Calculate unique action types for filter options
  const actionTypes = Array.from(new Set(logs.map(l => l.action))).sort();

  // Filters logic
  const filteredLogs = logs.filter(l => {
    const matchesSearch = 
      l.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.role.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = selectedRole === "all" || l.role.toLowerCase() === selectedRole.toLowerCase();
    const matchesAction = selectedActionType === "all" || l.action === selectedActionType;

    return matchesSearch && matchesRole && matchesAction;
  });

  // Calculate quick summary metrics
  const totalLogsCount = logs.length;
  const loginAttempts = logs.filter(l => l.action.toLowerCase().includes("login")).length;
  const recordsModified = logs.filter(l => {
    const a = l.action.toLowerCase();
    return a.includes("create") || a.includes("update") || a.includes("delete") || a.includes("saved") || a.includes("void");
  }).length;
  const failedLogins = logs.filter(l => l.action.toLowerCase().includes("failed login")).length;

  return (
    <div id="audit-logs-page" className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600 shrink-0 border border-emerald-100">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">System Audit Log</h1>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              Monitor operational activity, user sign-on records, and transaction modifications.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start md:self-center">
          <button
            onClick={fetchLogs}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100/80 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          {currentUser?.role === "admin" && (
            <button
              onClick={() => setConfirmClearOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Logs
            </button>
          )}
        </div>
      </div>

      {/* KPI Overviews */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-slate-50 rounded-lg text-slate-500 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Total Events</span>
            <span className="text-lg font-black text-slate-800 block mt-0.5">{totalLogsCount}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-emerald-50 rounded-lg text-emerald-500 shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Logs/Sign-ins</span>
            <span className="text-lg font-black text-slate-800 block mt-0.5">{loginAttempts}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-blue-50 rounded-lg text-blue-500 shrink-0">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">DB Modifications</span>
            <span className="text-lg font-black text-slate-800 block mt-0.5">{recordsModified}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-amber-50 rounded-lg text-amber-500 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Failed Logins</span>
            <span className="text-lg font-black text-slate-800 block mt-0.5">{failedLogins}</span>
          </div>
        </div>
      </div>

      {/* Filter and Table Card */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {/* Filters Panel */}
        <div className="p-4 border-b border-rose-100/10 bg-slate-50/50 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by username, logs content, or action keyword..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs font-medium placeholder-slate-400 text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 shrink-0">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-600 focus:outline-none pr-1 cursor-pointer"
              >
                <option value="all">All Roles</option>
                <option value="admin">Admin</option>
                <option value="finance">Finance</option>
                <option value="clinic">Clinic</option>
                <option value="inventory">Inventory Manager</option>
                <option value="system">System</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 shrink-0">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedActionType}
                onChange={(e) => setSelectedActionType(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-600 focus:outline-none pr-1 cursor-pointer max-w-[150px]"
              >
                <option value="all">All Actions</option>
                {actionTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Search results count / Active filters clear indicator */}
        {(searchTerm !== "" || selectedRole !== "all" || selectedActionType !== "all") && (
          <div className="px-5 py-2.5 bg-emerald-50/30 border-b border-emerald-100 flex items-center justify-between">
            <span className="text-xs text-slate-600 font-semibold">
              Filter Active: Found <strong className="text-emerald-700">{filteredLogs.length}</strong> matching log events.
            </span>
            <button
              onClick={() => {
                setSearchTerm("");
                setSelectedRole("all");
                setSelectedActionType("all");
              }}
              className="text-[10px] font-extrabold text-[#1a7a4a] hover:underline"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Logs Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-20 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin mx-auto" />
              <p className="text-xs text-slate-400 font-semibold">Retrieving system log records...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div id="no-logs" className="py-20 text-center max-w-sm mx-auto space-y-3">
              <div className="w-12 h-12 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-center text-slate-400 mx-auto">
                <Info className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">No activity logs found</h3>
              <p className="text-xs text-slate-400 font-medium">
                Try clearing your search text or filters. Or have users log in and complete tasks to generate history trails.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/60 uppercase text-[10px] font-extrabold tracking-wider text-slate-400 border-b border-slate-100">
                  <th className="py-3.5 px-5">Time</th>
                  <th className="py-3.5 px-4">Operator Account</th>
                  <th className="py-3.5 px-4">Workspace Privilege</th>
                  <th className="py-3.5 px-4">Action Type</th>
                  <th className="py-3.5 px-5">Operation Summary / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 divide-dashed">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/40 transition-colors text-xs">
                    {/* Time */}
                    <td className="py-3.5 px-5 whitespace-nowrap font-mono text-slate-500 font-medium">
                      {new Date(log.timestamp).toLocaleDateString()}{" "}{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    
                    {/* User */}
                    <td className="py-3.5 px-4 font-bold text-slate-700 capitalize">
                      {log.username}
                    </td>

                    {/* Role */}
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide uppercase border ${getRoleBadgeStyle(log.role)}`}>
                        {log.role}
                      </span>
                    </td>

                    {/* Action badge */}
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-extrabold tracking-medium ${getActionBadgeStyle(log.action)}`}>
                        {log.action}
                      </span>
                    </td>

                    {/* Details */}
                    <td className="py-3.5 px-5 text-slate-600 font-medium max-w-sm md:max-w-md truncate-hover">
                      <span className="block whitespace-pre-wrap break-words">{log.details}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-50 bg-slate-50/20 text-center">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
            Showing {filteredLogs.length} of {logs.length} logged actions. System keeps past 500 actions bounded.
          </span>
        </div>
      </div>

      {/* Confirmation Modal to Clear Logs */}
      {confirmClearOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-100 shadow-xl overflow-hidden p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="bg-rose-50 p-2.5 rounded-2xl text-rose-600 border border-rose-100 shrink-0">
                <AlertTriangle className="w-6 h-6 animate-pulse" />
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-slate-950 text-base">Confirm Logs Clearance</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                  This operation is permanent. It will empty all historical user activity trails, logins, and transactional audits.
                </p>
              </div>
            </div>

            <form onSubmit={handleClearLogs} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Verify Admin Password
                </label>
                <input
                  type="password"
                  placeholder="Enter administrator password..."
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-xs font-semibold placeholder-slate-400 text-slate-800 focus:outline-none focus:ring-1 focus:ring-rose-500/50"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmClearOpen(false);
                    setConfirmPassword("");
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 bg-slate-100 rounded-xl hover:bg-slate-200/80 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition"
                >
                  Clear System History
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
