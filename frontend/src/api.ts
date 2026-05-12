import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

export const api = axios.create({
  baseURL: `${BASE}/api`,
  timeout: 30000,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("auth_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const setAuthToken = async (token: string | null) => {
  if (token) await AsyncStorage.setItem("auth_token", token);
  else await AsyncStorage.removeItem("auth_token");
};

export const getAuthToken = () => AsyncStorage.getItem("auth_token");

export const COLORS = {
  bg: "#0A0A0A",
  surface: "#141414",
  elevated: "#1C1C1E",
  ruby: "#8B0000",
  rubyHover: "#A50000",
  gold: "#D4AF37",
  goldHover: "#F1C40F",
  textPrimary: "#FFFFFF",
  textSecondary: "#A1A1AA",
  textMuted: "#71717A",
  border: "rgba(255,255,255,0.08)",
  glass: "rgba(255,255,255,0.1)",
};
