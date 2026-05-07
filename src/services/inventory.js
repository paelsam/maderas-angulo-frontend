import { get, post, patch, del } from "@/services/client";

export const inventoryAPI = {
  listWoodTypes: (params) => get("/inventory/wood-types", params),
  getWoodType: (id) => get(`/inventory/wood-types/${id}`),
  createWoodType: (data) => post("/inventory/wood-types", data),
  updateWoodType: (id, data) => patch(`/inventory/wood-types/${id}`, data),
  deleteWoodType: (id) => del(`/inventory/wood-types/${id}`),

  listPieces: (params) => get("/inventory/pieces", params),
  getPiece: (id) => get(`/inventory/pieces/${id}`),
  createPiece: (data) => post("/inventory/pieces", data),
  updatePiece: (id, data) => patch(`/inventory/pieces/${id}`, data),
  deletePiece: (id) => del(`/inventory/pieces/${id}`),
};
