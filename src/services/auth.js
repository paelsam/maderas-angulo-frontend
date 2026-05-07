import { get, post } from "@/services/client";

export const authAPI = {
  login: (email, password) => post("/auth/login", { email, password }),
  register: (data) => post("/auth/register", data),
  logout: () => post("/auth/logout"),
  me: () => get("/auth/me"),
};
