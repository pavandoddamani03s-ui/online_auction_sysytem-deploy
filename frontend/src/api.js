import axios from "axios";
export const API = axios.create({ baseURL: "http://192.168.3.194:5001/api" });
API.interceptors.request.use(config => {
  const token = localStorage.getItem("bid_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});