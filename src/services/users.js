import { get, post, patch } from "@/services/client";

export const usersAPI = {
  list: () => get("/users/"),
  get: (id) => get(`/users/${id}`),
  create: (data) => post("/users/", data),
  update: (id, data) => patch(`/users/${id}`, data),
};
