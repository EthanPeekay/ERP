import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const DEFAULT_LOCAL_DB_PATH = path.join(process.cwd(), "src", "db.json");
const DB_PATH = process.env.DB_PATH || DEFAULT_LOCAL_DB_PATH;

// Default user roles and credentials
const DEFAULT_USERS = {
  admin: {
    password: "medawa2024",
    role: "admin",
    label: "Administrator",
    allowedPages: ["dashboard", "invoices", "orders", "quotations", "customers", "receipts", "expenditures", "accounts", "inventory", "reports", "settings", "logs"]
  },
  finance: {
    password: "finance123",
    role: "finance",
    label: "Finance Officer",
    allowedPages: ["dashboard", "invoices", "quotations", "customers", "receipts", "expenditures", "accounts", "reports"]
  },
  clinic: {
    password: "clinic123",
    role: "clinic",
    label: "Clinical Staff",
    allowedPages: ["dashboard", "invoices", "orders", "quotations", "customers", "receipts", "inventory"]
  },
  inventory: {
    password: "stock123",
    role: "inventory",
    label: "Inventory Manager",
    allowedPages: ["dashboard", "inventory", "orders"]
  }
};

// Helper to read database
function readDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      if (DB_PATH !== DEFAULT_LOCAL_DB_PATH && fs.existsSync(DEFAULT_LOCAL_DB_PATH)) {
        console.log(`[Database] Pre-seeding database from ${DEFAULT_LOCAL_DB_PATH} to ${DB_PATH}`);
        try {
          fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
          fs.copyFileSync(DEFAULT_LOCAL_DB_PATH, DB_PATH);
        } catch (copyErr) {
          console.error(`[Database] Failed to copy seed DB to ${DB_PATH}, creating default state.`, copyErr);
          const defaultState = {
            invoices: [],
            orders: [],
            quotations: [],
            customers: [],
            expenses: [],
            inventory: [],
            receipts: [],
            logs: [],
            users: { ...DEFAULT_USERS }
          };
          fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
          fs.writeFileSync(DB_PATH, JSON.stringify(defaultState, null, 2), "utf-8");
          return defaultState;
        }
      } else {
        const defaultState = {
          invoices: [],
          orders: [],
          quotations: [],
          customers: [],
          expenses: [],
          inventory: [],
          receipts: [],
          logs: [],
          users: { ...DEFAULT_USERS }
        };
        fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
        fs.writeFileSync(DB_PATH, JSON.stringify(defaultState, null, 2), "utf-8");
        return defaultState;
      }
    }
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const data = JSON.parse(raw);
    
    // Auto-migrate state for existing installations
    let changed = false;
    if (!data.users) {
      data.users = { ...DEFAULT_USERS };
      changed = true;
    }
    if (!data.logs) {
      data.logs = [];
      changed = true;
    }
    if (!data.quotations) {
      data.quotations = [];
      changed = true;
    }
    if (data.users && data.users.admin && (!data.users.admin.allowedPages || !data.users.admin.allowedPages.includes("logs"))) {
      if (!data.users.admin.allowedPages) {
        data.users.admin.allowedPages = [];
      }
      data.users.admin.allowedPages.push("logs");
      changed = true;
    }
    
    // Migrate default users and admin credentials for "quotations" access
    if (data.users) {
      for (const username of Object.keys(data.users)) {
        const u = data.users[username];
        const allowed = u.allowedPages || u.pages || [];
        if (["admin", "finance", "clinic"].includes(u.role) && !allowed.includes("quotations")) {
          u.allowedPages = [...allowed, "quotations"];
          changed = true;
        }
      }
    }
    
    if (changed) {
      fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
    }
    
    return data;
  } catch (error) {
    console.error("Failed to read DB, returning default.", error);
    return {
      invoices: [],
      orders: [],
      quotations: [],
      customers: [],
      expenses: [],
      inventory: [],
      receipts: [],
      logs: [],
      users: { ...DEFAULT_USERS }
    };
  }
}

// Helper to write database
function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Failed to write to DB.", error);
  }
}

// Helper helpers for audit logging
const getUserFromHeaders = (req: express.Request) => {
  const username = (req.headers["x-user-username"] as string) || "System";
  const role = (req.headers["x-user-role"] as string) || "system";
  return { username, role };
};

function logActivity(username: string, role: string, action: string, details: string) {
  try {
    const db = readDB();
    if (!db.logs) {
      db.logs = [];
    }
    const newLog = {
      id: "LOG-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      timestamp: new Date().toISOString(),
      username,
      role,
      action,
      details
    };
    db.logs.unshift(newLog); // Newest activity at the top
    
    // Keep logs size bounded (e.g. max 500 logs) to avoid unbounded JSON growth
    if (db.logs.length > 500) {
      db.logs = db.logs.slice(0, 500);
    }
    
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch (error) {
    console.error("Failed to write to audit logs.", error);
  }
}

const app = express();
const PORT = 3000;

app.use(express.json());

// 1. AUTHENTICATION & RBAC
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password required" });
  }

  const db = readDB();
  const user = db.users[username];
  if (!user || user.password !== password) {
    logActivity(username || "Unknown", "unknown", "Failed Login", `Failed login attempt.`);
    return res.status(401).json({ error: "Invalid username or password" });
  }

  // Return user without password
  const { password: _, ...safeUser } = user;
  const allowedPages = user.allowedPages || user.pages || [];
  logActivity(username, user.role, "Login", `User ${user.label} logged in successfully.`);
  res.json({ user: { key: username, ...safeUser, allowedPages } });
});

app.get("/api/auth/me", (req, res) => {
  const { username } = getUserFromHeaders(req);
  if (!username || username === "System") {
    return res.status(401).json({ error: "No active session" });
  }

  const db = readDB();
  const user = db.users[username];
  if (!user) {
    return res.status(404).json({ error: "User profile not found" });
  }

  const { password: _, ...safeUser } = user;
  const allowedPages = user.allowedPages || user.pages || [];
  res.json({ user: { key: username, ...safeUser, allowedPages } });
});

app.post("/api/auth/verify-admin", (req, res) => {
  const { password } = req.body;
  const db = readDB();
  const adminPwd = db.users.admin?.password || "medawa2024";
  if (password === adminPwd) {
    return res.json({ verified: true });
  }
  res.status(401).json({ verified: false, error: "Incorrect admin password" });
});

// Middleware to protect DELETE operations (requires Admin password verified)
const requireAdminDelete = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const adminPasswordHeader = req.headers["x-admin-password"];
  const db = readDB();
  const adminPwd = db.users.admin?.password || "medawa2024";
  if (adminPasswordHeader === adminPwd) {
    return next();
  }
  return res.status(403).json({ error: "Unauthorized. Admin credentials required for deletion." });
};

// AUDIT LOGS ENDPOINTS
app.get("/api/logs", (req, res) => {
  const db = readDB();
  res.json(db.logs || []);
});

app.post("/api/logs/clear", (req, res) => {
  const db = readDB();
  db.logs = [];
  writeDB(db);
  const { username, role } = getUserFromHeaders(req);
  logActivity(username, role, "Clear Logs", `Successfully cleared all system audit logs.`);
  res.json({ success: true });
});

app.post("/api/logs", (req, res) => {
  const { username, role } = getUserFromHeaders(req);
  const { action, details } = req.body;
  if (action) {
    logActivity(username, role, action, details || "");
  }
  res.json({ success: true });
});

// USER MANAGEMENT (SETTINGS CRUD)
app.get("/api/users", (req, res) => {
  const db = readDB();
  const safeUsers = Object.entries(db.users).map(([key, u]: [string, any]) => ({
    username: key,
    label: u.label,
    role: u.role,
    password: u.password,
    allowedPages: u.allowedPages || []
  }));
  res.json(safeUsers);
});

app.post("/api/users", (req, res) => {
  const db = readDB();
  const { username, label, role, password, allowedPages } = req.body;
  if (!username) {
    return res.status(400).json({ error: "Username is required" });
  }

  const isUpdate = !!db.users[username];
  db.users[username] = {
    password: password || "password123",
    role: role || "clinic",
    label: label || username,
    allowedPages: allowedPages || []
  };

  writeDB(db);
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    isUpdate ? "Update User" : "Create User",
    `${isUpdate ? "Updated" : "Created"} user account for "${username}" (${role})`
  );
  res.json({ success: true });
});

app.delete("/api/users/:username", (req, res) => {
  const db = readDB();
  const { username } = req.params;
  if (username === "admin") {
    return res.status(400).json({ error: "Default developer administrator account cannot be deleted." });
  }

  if (db.users[username]) {
    delete db.users[username];
    writeDB(db);
    const actor = getUserFromHeaders(req);
    logActivity(
      actor.username,
      actor.role,
      "Delete User",
      `Deleted user account "${username}"`
    );
    res.json({ success: true });
  } else {
    res.status(404).json({ error: "User not found" });
  }
});

// 2. DATA API
app.get("/api/data", (req, res) => {
  res.json(readDB());
});

// CREATE / UPDATE / DELETE INVOICES
app.post("/api/invoices", (req, res) => {
  const db = readDB();
  const invoice = req.body;
  const matchIdx = db.invoices.findIndex((inv: any) => inv.id === invoice.id);
  const isUpdate = matchIdx >= 0;
  
  const restoreStock = (inv: any) => {
    if (inv && inv.invoiceType !== "Proforma Invoice" && inv.status !== "cancelled" && Array.isArray(inv.items) && db.inventory) {
      inv.items.forEach((item: any) => {
        const invItem = db.inventory.find((i: any) => i.id === item.invId || i.name === item.name);
        if (invItem) {
          invItem.stock = (invItem.stock || 0) + (item.qty || 0);
        }
      });
    }
  };

  const deductStock = (inv: any) => {
    if (inv && inv.invoiceType !== "Proforma Invoice" && inv.status !== "cancelled" && Array.isArray(inv.items) && db.inventory) {
      inv.items.forEach((item: any) => {
        const invItem = db.inventory.find((i: any) => i.id === item.invId || i.name === item.name);
        if (invItem) {
          invItem.stock = Math.max(0, (invItem.stock || 0) - (item.qty || 0));
        }
      });
    }
  };

  if (isUpdate) {
    const oldInv = db.invoices[matchIdx];
    restoreStock(oldInv);
    deductStock(invoice);
    db.invoices[matchIdx] = invoice; // update
  } else {
    deductStock(invoice);
    db.invoices.unshift(invoice); // insert at start
  }
  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    isUpdate ? "Invoice Updated" : "Invoice Created",
    `${isUpdate ? "Updated" : "Raised new"} invoice ${invoice.id} (${invoice.invoiceType || "General Invoice"})`
  );
  
  res.json({ success: true, invoice });
});

app.delete("/api/invoices/:id", requireAdminDelete, (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const invToDelete = db.invoices.find((inv: any) => inv.id === id);
  if (invToDelete && invToDelete.invoiceType !== "Proforma Invoice" && invToDelete.status !== "cancelled" && Array.isArray(invToDelete.items) && db.inventory) {
    invToDelete.items.forEach((item: any) => {
      const invItem = db.inventory.find((i: any) => i.id === item.invId || i.name === item.name);
      if (invItem) {
        invItem.stock = (invItem.stock || 0) + (item.qty || 0);
      }
    });
  }
  db.invoices = db.invoices.filter((inv: any) => inv.id !== id);
  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    "Invoice Deleted",
    `Deleted invoice ${id} from system records`
  );
  
  res.json({ success: true });
});

// CREATE / UPDATE / DELETE ORDERS
app.post("/api/orders", (req, res) => {
  const db = readDB();
  const order = req.body;
  const matchIdx = db.orders.findIndex((ord: any) => ord.id === order.id);
  const isUpdate = matchIdx >= 0;
  
  if (isUpdate) {
    db.orders[matchIdx] = order;
  } else {
    db.orders.unshift(order);
  }
  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    isUpdate ? "Order Updated" : "Order Created",
    `${isUpdate ? "Updated" : "Created new"} order ${order.id} (Status: ${order.status})`
  );
  
  res.json({ success: true, order });
});

app.delete("/api/orders/:id", requireAdminDelete, (req, res) => {
  const db = readDB();
  const { id } = req.params;
  db.orders = db.orders.filter((ord: any) => ord.id !== id);
  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    "Order Deleted",
    `Deleted order ${id} from system records`
  );
  
  res.json({ success: true });
});

// CREATE / UPDATE / DELETE QUOTATIONS
app.post("/api/quotations", (req, res) => {
  const db = readDB();
  const quotation = req.body;
  const matchIdx = db.quotations.findIndex((q: any) => q.id === quotation.id);
  const isUpdate = matchIdx >= 0;
  
  if (isUpdate) {
    db.quotations[matchIdx] = quotation;
  } else {
    db.quotations.unshift(quotation);
  }
  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    isUpdate ? "Quotation Updated" : "Quotation Created",
    `${isUpdate ? "Updated" : "Created new"} quotation ${quotation.id} for ${quotation.customer} (Status: ${quotation.status})`
  );
  
  res.json({ success: true, quotation });
});

app.delete("/api/quotations/:id", requireAdminDelete, (req, res) => {
  const db = readDB();
  const { id } = req.params;
  db.quotations = db.quotations.filter((q: any) => q.id !== id);
  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    "Quotation Deleted",
    `Deleted quotation ${id} from system records`
  );
  
  res.json({ success: true });
});

// CREATE / UPDATE / DELETE CUSTOMERS
app.post("/api/customers", (req, res) => {
  const db = readDB();
  const customer = req.body;
  const matchIdx = db.customers.findIndex((c: any) => c.id === customer.id);
  const isUpdate = matchIdx >= 0;
  
  if (isUpdate) {
    db.customers[matchIdx] = customer;
  } else {
    db.customers.push(customer);
  }
  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    isUpdate ? "Customer Updated" : "Customer Created",
    `${isUpdate ? "Updated" : "Registered"} customer "${customer.name}" (${customer.company || "No Company"})`
  );
  
  res.json({ success: true, customer });
});

app.delete("/api/customers/:id", requireAdminDelete, (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const customer = db.customers.find((c: any) => c.id === id);
  const customerName = customer ? customer.name : id;
  db.customers = db.customers.filter((c: any) => c.id !== id);
  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    "Customer Deleted",
    `Deleted customer "${customerName}" from records`
  );
  
  res.json({ success: true });
});

// CREATE / UPDATE / DELETE EXPENSES
app.post("/api/expenses", (req, res) => {
  const db = readDB();
  const expense = req.body;
  const matchIdx = db.expenses.findIndex((e: any) => e.id === expense.id);
  const isUpdate = matchIdx >= 0;
  
  if (isUpdate) {
    db.expenses[matchIdx] = expense;
  } else {
    db.expenses.unshift(expense);
  }
  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    isUpdate ? "Expense Updated" : "Expense Created",
    `${isUpdate ? "Updated" : "Logged new"} expense of $${expense.amount} for "${expense.category}" (${expense.description})`
  );
  
  res.json({ success: true, expense });
});

app.delete("/api/expenses/:id", requireAdminDelete, (req, res) => {
  const db = readDB();
  const { id } = req.params;
  db.expenses = db.expenses.filter((e: any) => e.id !== id);
  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    "Expense Deleted",
    `Deleted registered expense entry ${id}`
  );
  
  res.json({ success: true });
});

// CREATE / UPDATE / DELETE INVENTORY ITEMS
app.post("/api/inventory", (req, res) => {
  const db = readDB();
  const item = req.body;
  const matchIdx = db.inventory.findIndex((i: any) => i.id === item.id);
  const isUpdate = matchIdx >= 0;
  
  if (!isUpdate) {
    const isDuplicate = db.inventory.some(
      (i: any) => i.name.trim().toLowerCase() === item.name.trim().toLowerCase()
    );
    if (isDuplicate) {
      return res.status(400).json({ error: "An item with this name already exists in the catalog." });
    }
  } else {
    // If updating, check that we don't change the name to a duplicate of another existing item
    const isDuplicateOfOther = db.inventory.some(
      (i: any) => i.id !== item.id && i.name.trim().toLowerCase() === item.name.trim().toLowerCase()
    );
    if (isDuplicateOfOther) {
      return res.status(400).json({ error: "Another item with this name already exists in the catalog." });
    }
  }
  
  if (isUpdate) {
    db.inventory[matchIdx] = item;
  } else {
    db.inventory.push(item);
  }
  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    isUpdate ? "Inventory Updated" : "Inventory Created",
    `${isUpdate ? "Updated stock/details of" : "Added new stock item"} "${item.name}" (Stock level: ${item.stock})`
  );
  
  res.json({ success: true, item });
});

app.delete("/api/inventory/:id", requireAdminDelete, (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const item = db.inventory.find((i: any) => i.id === id);
  const itemName = item ? item.name : id;
  db.inventory = db.inventory.filter((i: any) => i.id !== id);
  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    "Inventory Item Deleted",
    `Removed item "${itemName}" from active inventory`
  );
  
  res.json({ success: true });
});

// CREATE / DELETE RECEIPTS (updates status of linked invoices, and auto stock adjustments)
app.post("/api/receipts", (req, res) => {
  const db = readDB();
  const receipt = req.body;
  
  // Save receipt
  db.receipts.unshift(receipt);

  // If receipt is linked to invoice, mark invoice as paid
  let linkedInvoiceIsGeneral = false;
  if (receipt.invRef) {
    const invIdx = db.invoices.findIndex((i: any) => i.id === receipt.invRef);
    if (invIdx >= 0) {
      db.invoices[invIdx].status = "paid";
      db.invoices[invIdx].payMethod = receipt.method;
      if (db.invoices[invIdx].invoiceType !== "Proforma Invoice") {
        linkedInvoiceIsGeneral = true;
      }
    }
  }

  // Deduct stock for the items bought ONLY if not linked to a General Invoice (which already deducted stock)
  if (!linkedInvoiceIsGeneral && Array.isArray(receipt.items)) {
    receipt.items.forEach((item: any) => {
      const invItemIdx = db.inventory.findIndex((v: any) => v.id === item.invId);
      if (invItemIdx >= 0) {
        db.inventory[invItemIdx].stock = Math.max(0, db.inventory[invItemIdx].stock - item.qty);
      }
    });
  }

  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    "Receipt Created",
    `Issued receipt for transaction ${receipt.id}. Total received: $${receipt.total}. Method: ${receipt.method}`
  );
  
  res.json({ success: true, receipt });
});

app.delete("/api/receipts/:id", requireAdminDelete, (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const receipt = db.receipts.find((r: any) => r.id === id);

  if (receipt) {
    let linkedInvoiceIsGeneral = false;
    if (receipt.invRef) {
      const invIdx = db.invoices.findIndex((i: any) => i.id === receipt.invRef);
      if (invIdx >= 0 && db.invoices[invIdx].invoiceType !== "Proforma Invoice") {
        linkedInvoiceIsGeneral = true;
      }
    }

    // 1. Restore stock levels ONLY if they were deducted by this receipt
    if (!linkedInvoiceIsGeneral && Array.isArray(receipt.items)) {
      receipt.items.forEach((item: any) => {
        const invItemIdx = db.inventory.findIndex((v: any) => v.id === item.invId);
        if (invItemIdx >= 0) {
          db.inventory[invItemIdx].stock = db.inventory[invItemIdx].stock + item.qty;
        }
      });
    }

    // 2. Revert invoice to pending
    if (receipt.invRef) {
      const invIdx = db.invoices.findIndex((i: any) => i.id === receipt.invRef);
      if (invIdx >= 0) {
        db.invoices[invIdx].status = "pending";
        db.invoices[invIdx].payMethod = "";
      }
    }

    // 3. Delete receipt
    db.receipts = db.receipts.filter((r: any) => r.id !== id);
  }

  writeDB(db);
  
  const actor = getUserFromHeaders(req);
  logActivity(
    actor.username,
    actor.role,
    "Receipt Voided",
    `Voided and deleted receipt transaction ${id}, restoring associated inventory stock levels.`
  );
  
  res.json({ success: true });
});


// Serve React app via Vite in Dev or Static files in Prod
async function startServer() {
  try {
    readDB();
  } catch (err) {
    console.error("Error initializing database during startServer:", err);
  }

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
