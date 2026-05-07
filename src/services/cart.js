import { get, post, patch, del } from "@/services/client";

export const cartAPI = {
  getCart: () => get("/cart/"),
  addItem: (piece_id, quantity) => post("/cart/", { piece_id, quantity }),
  updateItem: (item_id, quantity) => patch(`/cart/${item_id}`, { quantity }),
  removeItem: (item_id) => del(`/cart/${item_id}`),
  clearCart: () => del("/cart/"),
};
