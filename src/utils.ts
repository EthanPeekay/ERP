import { InvoiceItem } from "./types";
// @ts-ignore
import companyLogo from "./assets/images/company_logo_1781528585707.jpg";

export const fmt = (n: number | string): string => {
  return "$" + Number(n || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export const fmtD = (d: string): string => {
  if (!d) return "";
  const parts = d.split("-");
  if (parts.length !== 3) return d;
  const [y, m, dd] = parts;
  return `${dd}/${m}/${y}`;
};

export const invTotal = (items: InvoiceItem[]): number => {
  return items.reduce((s, it) => s + (it.qty || 0) * (it.price || 0), 0);
};

export const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const MNF = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export const MEDAWA = {
  name: "MedAwa International",
  tagline: "Prosthetics, Orthotics & Mobility Solutions",
  address: "39 Honey Drive, Belvedere, Harare, Zimbabwe",
  tel: "+263 86 4428 7874",
  mobile: "+263 77 613 3202",
  email: "medawainternational@gmail.com"
};

export const LOGO_URL = companyLogo;

export const apiFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const cachedUser = localStorage.getItem("medawa_erp_user");
  let username = "System";
  let role = "system";
  if (cachedUser) {
    try {
      const parsed = JSON.parse(cachedUser);
      username = parsed.key || parsed.username || "System";
      role = parsed.role || "system";
    } catch (e) {
      // ignore
    }
  }

  const modifiedInit = { ...(init || {}) };
  const headers = new Headers(modifiedInit.headers || {});
  if (cachedUser) {
    if (!headers.has("x-user-username")) {
      headers.set("x-user-username", username);
    }
    if (!headers.has("x-user-role")) {
      headers.set("x-user-role", role);
    }
  }
  modifiedInit.headers = headers;
  return fetch(input, modifiedInit);
};
