import { get } from "@/services/client";

export const adminAPI = {
  metrics: () => get("/admin/metrics"),
  costs: () => get("/admin/costs"),
  auditLogs: (params) => get("/admin/audit-logs", params),
};
