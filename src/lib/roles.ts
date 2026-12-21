export type Role = "superadmin" | "admin" | "support" | "user";

export const ROLE_LABEL: Record<Role, string> = { superadmin: "Superadmin", admin: "Admin", support: "Support", user: "User" };

export const ROLE_INFO: Record<Role, string> = {
  superadmin: "Everything: change roles, edit or delete any user, see all data.",
  admin: "See every user, edit customer records (status, tags, notes) and open the dashboard.",
  support: "See every user and write customer notes. Cannot change roles.",
  user: "A normal visitor. Can only see and change their own data.",
};

export const isStaff = (role: Role) => role !== "user";
