import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Image, Alert } from "react-native";
import { useRouter } from "expo-router";
import { api, COLORS } from "../../src/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/auth";

export default function Profile() {
  const router = useRouter();
  const { user, logout, refresh } = useAuth();
  const [wallet, setWallet] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.get("/wallet/me");
      setWallet(r.data);
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  useEffect(() => { load(); }, [load]);

  if (!user) return null;
  const isCreator = user.role === "creator";

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.ruby} />}
      >
        <View style={{ flexDirection: "row", justifyContent: "flex-end", marginBottom: -8 }}>
          <TouchableOpacity onPress={() => router.push("/settings")} testID="profile-settings" style={{ padding: 8 }}>
            <Ionicons name="settings-outline" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
        <View style={styles.profileBox}>
          <View style={styles.avatar}>
            {user.avatar_b64 ? <Image source={{ uri: user.avatar_b64 }} style={{ width: "100%", height: "100%" }} /> : <Ionicons name="person" size={40} color={COLORS.textMuted} />}
          </View>
          <Text style={styles.name}>{user.display_name}</Text>
          <View style={styles.roleBadge}>
            <Ionicons name={isCreator ? "star" : "heart"} size={12} color={COLORS.gold} />
            <Text style={styles.roleBadgeText}>{isCreator ? "CREADOR" : "SUSCRIPTOR"}</Text>
          </View>
          {user.is_verified_18 && (
            <View style={[styles.roleBadge, { marginTop: 6, borderColor: "rgba(74,222,128,0.4)", backgroundColor: "rgba(74,222,128,0.1)" }]}>
              <Ionicons name="checkmark-circle" size={12} color="#4ade80" />
              <Text style={[styles.roleBadgeText, { color: "#4ade80" }]}>VERIFICADO +18</Text>
            </View>
          )}
        </View>

        {isCreator && (
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{user.rating.toFixed(1)}</Text>
              <Text style={styles.statLabel}>Rating</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{user.encounters_done}</Text>
              <Text style={styles.statLabel}>Encuentros</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: COLORS.gold }]}>{user.score_points}</Text>
              <Text style={styles.statLabel}>Puntos</Text>
            </View>
          </View>
        )}

        {wallet && (
          <View style={styles.walletBox}>
            <Text style={styles.walletLabel}>{isCreator ? "Tus ganancias" : "Tu cartera"}</Text>
            <Text style={styles.walletAmount}>{(wallet.balance || 0).toFixed(2)}€</Text>
            {isCreator && (
              <Text style={styles.walletHint}>
                Ganas el 80% de cada pago + 5% extra como prima por encuentro verificado.
              </Text>
            )}
          </View>
        )}

        {isCreator && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => router.push("/post/create")} testID="profile-create-post-btn">
            <Ionicons name="add-circle-outline" size={20} color="#fff" />
            <Text style={styles.actionText}>Nueva publicación</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.actionBtn} onPress={() => router.push(`/creator/${user.id}`)} testID="profile-view-mine-btn">
          <Ionicons name="eye-outline" size={20} color="#fff" />
          <Text style={styles.actionText}>Ver mi perfil público</Text>
        </TouchableOpacity>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Transacciones recientes</Text>
          {wallet?.transactions?.length ? (
            wallet.transactions.slice(0, 5).map((t: any) => (
              <View key={t.id} style={styles.txRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txType}>{t.type === "subscription" ? "Suscripción" : "Encuentro"}</Text>
                  <Text style={styles.txDate}>{new Date(t.created_at).toLocaleDateString("es")}</Text>
                </View>
                <Text style={[styles.txAmount, { color: t.creator_id === user.id ? "#4ade80" : COLORS.textSecondary }]}>
                  {t.creator_id === user.id ? "+" : "-"}{((t.creator_id === user.id ? (t.creator_earn + (t.bonus || 0)) : t.amount) || 0).toFixed(2)}€
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>Sin transacciones aún</Text>
          )}
        </View>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: "transparent", borderColor: COLORS.border, borderWidth: 1, marginTop: 32 }]}
          onPress={() => {
            Alert.alert("Cerrar sesión", "¿Seguro que quieres salir?", [
              { text: "Cancelar", style: "cancel" },
              { text: "Salir", style: "destructive", onPress: async () => { await logout(); router.replace("/"); } },
            ]);
          }}
          testID="profile-logout-btn"
        >
          <Ionicons name="log-out-outline" size={20} color={COLORS.textSecondary} />
          <Text style={[styles.actionText, { color: COLORS.textSecondary }]}>Cerrar sesión</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  profileBox: { alignItems: "center", paddingVertical: 24 },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: COLORS.elevated, alignItems: "center", justifyContent: "center", borderColor: COLORS.gold, borderWidth: 2, overflow: "hidden" },
  name: { color: "#fff", fontSize: 24, fontWeight: "300", marginTop: 12, letterSpacing: 1 },
  roleBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(212,175,55,0.1)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderColor: "rgba(212,175,55,0.3)", borderWidth: 1, marginTop: 8 },
  roleBadgeText: { color: COLORS.gold, fontSize: 10, letterSpacing: 2, fontWeight: "600" },
  statsRow: { flexDirection: "row", gap: 12, marginTop: 8 },
  statBox: { flex: 1, backgroundColor: COLORS.surface, borderColor: COLORS.border, borderWidth: 1, borderRadius: 16, padding: 16, alignItems: "center" },
  statValue: { color: "#fff", fontSize: 24, fontWeight: "300" },
  statLabel: { color: COLORS.textMuted, fontSize: 11, letterSpacing: 1, marginTop: 4 },
  walletBox: { marginTop: 16, padding: 20, borderRadius: 16, backgroundColor: COLORS.surface, borderColor: "rgba(212,175,55,0.3)", borderWidth: 1 },
  walletLabel: { color: COLORS.gold, fontSize: 11, letterSpacing: 2 },
  walletAmount: { color: "#fff", fontSize: 36, fontWeight: "300", marginTop: 8 },
  walletHint: { color: COLORS.textMuted, fontSize: 11, marginTop: 8, lineHeight: 16 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: COLORS.ruby, padding: 16, borderRadius: 12, marginTop: 12, justifyContent: "center" },
  actionText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  section: { marginTop: 24 },
  sectionTitle: { color: COLORS.gold, fontSize: 11, letterSpacing: 2, marginBottom: 12 },
  txRow: { flexDirection: "row", alignItems: "center", padding: 14, backgroundColor: COLORS.surface, borderRadius: 12, marginBottom: 8, borderColor: COLORS.border, borderWidth: 1 },
  txType: { color: "#fff", fontSize: 14 },
  txDate: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  txAmount: { fontSize: 16, fontWeight: "600" },
  empty: { color: COLORS.textMuted, fontSize: 13 },
});
