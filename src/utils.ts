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

export const BANK_OPTIONS = [
  {
    id: "none",
    label: "-- Select Banking Details --",
    details: ""
  },
  {
    id: "bank1",
    label: "Bank 1: FIRST CAPITAL (ZIG)",
    details: "BANK NAME: FIRST CAPITAL (ZIG)\nACC NAME: MED AWA INTERNATIONAL\nACC NUMBER: 59304530581\nBRANCH: BBG"
  },
  {
    id: "bank2",
    label: "Bank 2: Banc ABC (USD)",
    details: "BANK NAME: Banc ABC (USD)\nACC NAME: MED AWA INTERNATIONAL\nACC NUMBER: 14918946633015\nBRANCH: 21125"
  },
  {
    id: "bank3",
    label: "Bank 3: CABS (ZIG)",
    details: "BANK NAME: CABS (ZIG)\nACC NAME: MED AWA INTERNATIONAL\nACC NUMBER: 1128887835\nBRANCH: 0055"
  },
  {
    id: "bank4",
    label: "Bank 4: BancABC",
    details: "BANK NAME: BancABC\nACC NAME: MED AWA INTERNATIONAL\nACC NUMBER: 14918945502011\nBRANCH CODE: 21125"
  },
  {
    id: "bank5",
    label: "Bank 5: FIRST CAPITAL (USD)",
    details: "BANK NAME: FIRST CAPITAL (USD)\nACC NAME: MED AWA INTERNATIONAL\nACC NUMBER: 59304530590"
  },
  {
    id: "bank6",
    label: "Bank 6: IDBZ",
    details: "BANK NAME: IDBZ\nACC NAME: MED AWA INTERNATIONAL\nACC NUMBER: 99982200088540004"
  }
];
