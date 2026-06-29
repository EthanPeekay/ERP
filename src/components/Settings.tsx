import React, { useState, useEffect } from "react";
import { Users, UserPlus, Key, Shield, Trash2, Edit2, CheckCircle2, AlertTriangle, Save, RefreshCw } from "lucide-react";
import { Role } from "../types";
import { apiFetch } from "../utils";

const fetch = apiFetch;

interface UserProfile {
  username: string;
  label: string;
  role: string;
  password?: string;
  allowedPages: string[];
}

interface SettingsProps {
  currentUser: { key: string; label: string; role: Role } | null;
  onToast: (msg: string, success?: boolean) => void;
}

const AVAILABLE_PAGES = [
  { id: "dashboard", label: "Dashboard", desc: "Overview analytics metrics & KPI counters" },
  { id: "invoices", label: "Invoices", desc: "Commercial invoicing, status tracking & PDF generation" },
  { id: "orders", label: "Orders", desc: "Patient orthotics/prosthetics request lifecycles" },
  { id: "customers", label: "Customers", desc: "Unified CRM database & health profiles" },
  { id: "receipts", label: "Receipts", desc: "Cash receipting, payment logs & stock auto-deduction" },
  { id: "expenditures", label: "Expenditures", desc: "Log company operating expenses & procurement costs" },
  { id: "accounts", label: "Books of Accounts", desc: "Double-entry bookkeeping & ledgers" },
  { id: "inventory", label: "Inventory", desc: "Warehouse stock management, SKU audits & counts" },
  { id: "reports", label: "Reports", desc: "Financial balance sheet & clinical stats visualization" },
  { id: "settings", label: "Settings", desc: "Administrative panel & RBAC configuration permissions" },
  { id: "logs", label: "Audit Logs", desc: "System activity logs, logins, adjustments & transaction auditing" },
];

export default function Settings({ currentUser, onToast }: SettingsProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form states
  const [username, setUsername] = useState("");
  const [label, setLabel] = useState("");
  const [role, setRole] = useState("clinic");
  const [password, setPassword] = useState("");
  const [selectedPages, setSelectedPages] = useState<string[]>([]);
  const [editingUsername, setEditingUsername] = useState<string | null>(null);

  // Load user database
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      onToast("Could not retrieve user roles database", false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handlePageToggle = (pageId: string) => {
    if (selectedPages.includes(pageId)) {
      setSelectedPages(selectedPages.filter((p) => p !== pageId));
    } else {
      setSelectedPages([...selectedPages, pageId]);
    }
  };

  const handleRolePreset = (selectedRole: string) => {
    setRole(selectedRole);
    // Suggest native baseline pages by role
    if (selectedRole === "admin") {
      setSelectedPages(AVAILABLE_PAGES.map((p) => p.id));
    } else if (selectedRole === "finance") {
      setSelectedPages(["dashboard", "invoices", "customers", "receipts", "expenditures", "accounts", "reports"]);
    } else if (selectedRole === "clinic") {
      setSelectedPages(["dashboard", "invoices", "orders", "customers", "receipts", "inventory"]);
    } else if (selectedRole === "inventory") {
      setSelectedPages(["dashboard", "inventory", "orders"]);
    }
  };

  const handleEditInit = (u: UserProfile) => {
    setEditingUsername(u.username);
    setUsername(u.username);
    setLabel(u.label);
    setRole(u.role);
    setPassword(u.password || "");
    setSelectedPages(u.allowedPages || []);
  };

  const clearForm = () => {
    setEditingUsername(null);
    setUsername("");
    setLabel("");
    setRole("clinic");
    setPassword("");
    setSelectedPages([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !label) {
      onToast("Username and display label are required.", false);
      return;
    }

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.toLowerCase().trim(),
          label,
          role,
          password: password || "password123",
          allowedPages: selectedPages,
        }),
      });

      if (res.ok) {
        onToast(editingUsername ? `User profile '${username}' updated.` : `New user '${username}' created successfully.`);
        clearForm();
        fetchUsers();
      } else {
        onToast("Error saving user details.", false);
      }
    } catch (error) {
      onToast("Connection failed.", false);
    }
  };

  const handleDeleteUser = async (targetUsername: string) => {
    if (targetUsername === "admin") {
      onToast("The root developer admin account cannot be deleted.", false);
      return;
    }
    if (currentUser && targetUsername === currentUser.key) {
      onToast("You cannot delete your own currently active session.", false);
      return;
    }

    if (!confirm(`Are you absolutely sure you want to permanently revoke system privileges and delete user '${targetUsername}'?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/users/${targetUsername}`, {
        method: "DELETE",
      });
      if (res.ok) {
        onToast(`User profile for '${targetUsername}' revoked.`);
        fetchUsers();
      } else {
        const err = await res.json();
        onToast(err.error || "Deactivation failed.", false);
      }
    } catch (err) {
      onToast("Connection failed.", false);
    }
  };

  return (
    <div className="space-y-6" id="settings-management-view">
      {/* Top Banner and Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#1a7a4a] flex items-center justify-center shadow-inner">
            <Shield size={24} />
          </div>
          <div>
            <h1 className="font-extrabold text-xl text-slate-800 tracking-tight">Privileges & Team Accounts</h1>
            <p className="text-xs text-slate-500 font-medium mt-1">Configure system credentials, module access privileges & role permissions</p>
          </div>
        </div>
        <button
          onClick={fetchUsers}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 transition cursor-pointer self-start sm:self-center"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Refresh Registry
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Registered Users Register */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-100">
          <div className="p-5 flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
              <Users size={16} className="text-emerald-600" />
              <span>Registry of Staff Accounts ({users.length})</span>
            </h3>
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full">
              System Authorized
            </span>
          </div>

          <div className="p-5 space-y-4">
            {loading ? (
              <div className="py-20 flex flex-col justify-center items-center gap-2">
                <RefreshCw size={24} className="text-emerald-600 animate-spin" />
                <span className="text-xs font-semibold text-slate-400">Loading RBAC database...</span>
              </div>
            ) : users.length === 0 ? (
              <div className="py-20 text-center text-slate-400 font-semibold text-xs">
                No users found. Re-run local server build to seed database context.
              </div>
            ) : (
              <div className="space-y-3.5">
                {users.map((u) => {
                  const isActive = currentUser?.key === u.username;
                  return (
                    <div
                      key={u.username}
                      className={`p-4 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 hover:shadow-sm ${
                        isActive
                          ? "bg-emerald-50/40 border-emerald-200/50"
                          : "bg-slate-50/50 border-slate-100 hover:bg-slate-50 hover:border-slate-200"
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-[#111] text-xs">
                            {u.label}
                          </span>
                          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full capitalize bg-emerald-600 text-white shadow-sm">
                            {u.role}
                          </span>
                          {isActive && (
                            <span className="text-[9px] font-extrabold bg-[#1a7a4a] text-white px-2 py-0.5 rounded-full">
                              You (Active Session)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Key size={10} className="text-slate-400" />
                          <span>Username/Slug Check: <code>{u.username}</code></span>
                          <span className="text-slate-300">|</span>
                          <span>Password: <code className="bg-slate-100 px-1 rounded text-slate-700">{u.password}</code></span>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap pt-1.5">
                          <span className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 mr-1">Modules:</span>
                          {u.allowedPages.map((pageId) => {
                            const pageMeta = AVAILABLE_PAGES.find((p) => p.id === pageId);
                            return (
                              <span
                                key={pageId}
                                className="text-[9px] font-bold bg-white text-slate-700 px-1.5 py-0.5 rounded border border-slate-200"
                                title={pageMeta?.desc}
                              >
                                {pageMeta?.label || pageId}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 self-end md:self-center">
                        <button
                          type="button"
                          onClick={() => handleEditInit(u)}
                          className="p-2 text-slate-400 hover:text-[#1a7a4a] hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition cursor-pointer"
                          title="Configure Profile & Settings"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={u.username === "admin" || isActive}
                          onClick={() => handleDeleteUser(u.username)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition disabled:opacity-30 cursor-pointer"
                          title={u.username === "admin" ? "Root admin cannot be deleted" : "Delete account"}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Add/Edit account Form */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 shadow-sm h-fit">
          <form onSubmit={handleSubmit} className="divide-y divide-slate-100">
            <div className="p-5 flex items-center gap-2">
              <UserPlus size={16} className="text-[#1a7a4a]" />
              <h3 className="font-extrabold text-sm text-slate-800">
                {editingUsername ? `Modify account: ${editingUsername}` : "Create Authorized Account"}
              </h3>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">
                  System Login Slug / Username *
                </label>
                <input
                  type="text"
                  required
                  disabled={editingUsername !== null}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. medawamanager"
                  className="px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white disabled:opacity-50 font-mono"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">
                  Full Staff Member Name *
                </label>
                <input
                  type="text"
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. Dr. Jane Smith"
                  className="px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">
                    Baseline Role Role *
                  </label>
                  <select
                    value={role}
                    onChange={(e) => handleRolePreset(e.target.value)}
                    className="px-3 py-2.5 border border-slate-200 bg-slate-50 text-slate-800 text-xs rounded-xl focus:outline-none"
                  >
                    <option value="admin">Administrator</option>
                    <option value="finance">Finance Officer</option>
                    <option value="clinic">Clinical Staff</option>
                    <option value="inventory">Inventory Manager</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">
                    Operational Password *
                  </label>
                  <input
                    type="text"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Provide secret key"
                    className="px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white font-mono"
                  />
                </div>
              </div>

              {/* Module privileges checkbox list */}
              <div className="pt-2">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">
                    Configure Allowed Page privileges *
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedPages.length === AVAILABLE_PAGES.length) {
                        setSelectedPages([]);
                      } else {
                        setSelectedPages(AVAILABLE_PAGES.map((p) => p.id));
                      }
                    }}
                    className="text-[10px] font-extrabold text-emerald-600 hover:underline"
                  >
                    Toggle All
                  </button>
                </div>

                <div className="max-h-60 overflow-y-auto mt-2.5 divide-y divide-slate-50 select-none">
                  {AVAILABLE_PAGES.map((p) => {
                    const isChecked = selectedPages.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        onClick={() => handlePageToggle(p.id)}
                        className={`flex items-start gap-2.5 py-2 px-1 rounded-lg transition-colors cursor-pointer ${
                          isChecked ? "bg-emerald-50/20" : "hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // custom handled on div click
                          className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5"
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-800 leading-none">
                            {p.label}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 leading-tight font-medium">
                            {p.desc}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-3">
                {editingUsername && (
                  <button
                    type="button"
                    onClick={clearForm}
                    className="flex-1 px-4 py-2.5 text-xs font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 px-5 py-2.5 text-xs font-bold text-white bg-[#1a7a4a] hover:bg-[#115332] rounded-xl shadow transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Save size={13} />
                  <span>{editingUsername ? "Update Profile" : "Register Account"}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
