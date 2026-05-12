import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator, Alert, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { api, COLORS } from "../src/api";
import { useT } from "../src/i18n";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

export default function Admin() {
  const router = useRouter();
  const { t } = useT();
  const [pending, setPending] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.get("/admin/pending");
      setPending(r.data);
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "Error");
    } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const review = async (id: string, action: "approve" | "reject") => {
    try {
      await api.post(`/admin/users/${id}/${action}`);
      load();
    } catch (e: any) { Alert.alert("Error", e?.response?.data?.detail || "Error"); }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} testID="admin-back"><Ionicons name="chevron-back" size={26} color="#fff" /></TouchableOpacity>
        <Text style={styles.headerTitle}>{t("pending_verifications")}</Text>
        <View style={{ width: 26 }} />
      </View>
      {loading ? <ActivityIndicator color={COLORS.ruby} style={{ marginTop: 40 }} /> : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.ruby} />}>
          {pending.length === 0 && <Text style={styles.empty}>{t("no_pending")}</Text>}
          {pending.map((u) => (
            <View key={u.id} style={styles.card} testID={`admin-pending-${u.id}`}>
              <View style={styles.row}>
                {u.selfie_b64 && u.selfie_b64.startsWith("data:image") ? (
                  <Image source={{ uri: u.selfie_b64 }} style={styles.selfie} />
                ) : (
                  <View style={[styles.selfie, { alignItems: "center", justifyContent: "center", backgroundColor: COLORS.elevated }]}>
                    <Ionicons name="person" size={24} color={COLORS.textMuted} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{u.display_name}</Text>
                  <Text style={styles.meta}>{u.email}</Text>
                  <Text style={styles.meta}>{u.role} · {u.age} · {u.city}</Text>
                  <Text style={styles.meta}>DNI: {u.dni_b64 ? "OK" : "—"} · Selfie: {u.selfie_b64 ? "OK" : "—"}</Text>
                </View>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity style={[styles.btn, styles.reject]} onPress={() => review(u.id, "reject")} testID={`admin-reject-${u.id}`}>
                  <Ionicons name="close-circle" size={16} color="#fff" />
                  <Text style={styles.btnTxt}>{t("reject")}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.btn, styles.approve]} onPress={() => review(u.id, "approve")} testID={`admin-approve-${u.id}`}>
                  <Ionicons name="checkmark-circle" size={16} color="#000" />
                  <Text style={[styles.btnTxt, { color: "#000" }]}>{t("approve")}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomColor: COLORS.border, borderBottomWidth: 1 },
  headerTitle: { color: "#fff", fontSize: 18, letterSpacing: 1 },
  card: { backgroundColor: COLORS.surface, borderColor: COLORS.border, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10 },
  row: { flexDirection: "row", gap: 12 },
  selfie: { width: 70, height: 70, borderRadius: 35 },
  name: { color: "#fff", fontSize: 16, fontWeight: "600" },
  meta: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  actions: { flexDirection: "row", gap: 8, marginTop: 12 },
  btn: { flex: 1, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, padding: 10, borderRadius: 999 },
  reject: { backgroundColor: COLORS.ruby },
  approve: { backgroundColor: COLORS.gold },
  btnTxt: { color: "#fff", fontSize: 13, fontWeight: "600" },
  empty: { color: COLORS.textMuted, textAlign: "center", marginTop: 40 },
});
