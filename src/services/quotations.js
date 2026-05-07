import { get, post, patch, getBlob } from "@/services/client";

export const quotationsAPI = {
  list: (params) => get("/quotations/", params),
  get: (id) => get(`/quotations/${id}`),
  create: (data) => post("/quotations/", data),
  update: (id, data) => patch(`/quotations/${id}`, data),
  addPayment: (id, data) => post(`/quotations/${id}/payments`, data),
  listPayments: (id) => get(`/quotations/${id}/payments`),
  downloadPDF: (id) => getBlob(`/quotations/${id}/download`),
};
