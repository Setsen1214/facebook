// English copy; mirrors locales/mn/admin.ts (same keys).
export const adminCopy = {
  loginTitle: "Admin sign-in",
  loginSubmit: "Log in",
  expired: "Your admin session ended after 8 hours of inactivity. Please log in again.",
  forbiddenTitle: "Access denied",
  forbiddenBody: "You don't have permission to view this page.",
  toHome: "Back to home",
  shellTitle: "Admin",
  navLabel: "Admin menu",
  nav: {
    home: "Dashboard", verification: "Verification", reports: "Reports", users: "Users",
    categories: "Categories", sources: "Sources", audit: "Audit log", scam: "Scam reports", outlets: "Outlets", teen: "Teen space",
  },
  logout: "Log out",
  dashboardTitle: "Dashboard",
  dashboardBody: "More detailed metrics are coming in the next phase.",
  roleLabel: { moderator: "Moderator", admin: "Admin" },
} as const;

export const auditCopy = {
  title: "Audit log",
  caption: "Admin actions, newest first",
  columns: { time: "Date", actor: "Actor", action: "Action", target: "Target", details: "Details" },
  empty: "No entries.",
  next: "Next page",
  first: "First page",
  system: "System",
} as const;
