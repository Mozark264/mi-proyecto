import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, setAuthToken, getAuthToken } from "./api";

export type User = {
  id: string;
  email: string;
  display_name: string;
  role: "creator" | "subscriber";
  bio: string;
  avatar_b64?: string | null;
  is_verified_18: boolean;
  is_creator: boolean;
  free_subscription: boolean;
  premium_price: number;
  encounter_min_price: number;
  encounter_max_price: number;
  rating: number;
  reviews_count: number;
  encounters_done: number;
  score_points: number;
  age?: number;
  city?: string;
  profession?: string;
  education?: string;
  language?: string;
  hair_color?: string;
  skin_tone?: string;
  height_cm?: number | null;
  body_type?: string;
  has_place?: boolean;
  place_types?: string[];
  available_now?: boolean;
  photos_b64?: string[];
  verification_status?: "pending" | "verified" | "rejected";
  diversity_score?: number;
  unique_partners?: number;
};

type Ctx = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const t = await getAuthToken();
      if (!t) {
        setUser(null);
        return;
      }
      const r = await api.get("/auth/me");
      setUser(r.data);
    } catch (e: any) {
      // Only clear user on auth errors (401), not on transient network issues
      if (e?.response?.status === 401) {
        setUser(null);
        await setAuthToken(null);
      }
    }
  };

  useEffect(() => {
    (async () => {
      await refresh();
      setLoading(false);
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const r = await api.post("/auth/login", { email, password });
    await setAuthToken(r.data.token);
    setUser(r.data.user);
  };

  const register = async (data: any) => {
    const r = await api.post("/auth/register", data);
    await setAuthToken(r.data.token);
    setUser(r.data.user);
  };

  const logout = async () => {
    await setAuthToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
