import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { api, COLORS } from "../../src/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/auth";

type Encounter = {
  id: string;
  subscriber_id: string;
  subscriber_name: string;
  creator_id: string;
  creator_name: string;
  proposed_date: string;
  location_label: string;
  final_price: number;
  status: string;
};

const STATUS_LABEL: Record<string, string> = {
  booked: "Reservado",
  verified: "Verificado",
  reviewed: "Completado",
};

const STATUS_COLOR: Record<string, string> = {
  booked: COLORS.gold,
  verified: "#4ade80",
  reviewed: "#A1A1AA",
};

export default function Encounters() {
  const router = useRouter();
  const { user } = useAuth();
  const [items, setItems] = useState<Encounter[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.get("/encounters/me");
      setItems(r.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Encuentros</Text>
        <Text style={styles.subtitle}>Tu historial y próximas citas</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.ruby} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.id}
          renderItem={({ item }) => {
            const isCreator = item.creator_id === user?.id;
            const otherName = isCreator ? item.subscriber_name : item.creator_name;
            const date = new Date(item.proposed_date);
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => router.push(`/encounter/${item.id}`)}
                testID={`encounter-card-${item.id}`}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.cardName}>{otherName}</Text>
                  <View style={[styles.badge, { borderColor: STATUS_COLOR[item.status] || COLORS.gold }]}>
                    <Text style={[styles.badgeText, { color: STATUS_COLOR[item.status] || COLORS.gold }]}>
                      {STATUS_LABEL[item.status] || item.status}
                    </Text>
                  </View>
                </View>
                <View style={styles.row}>
                  <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.rowText}>{date.toLocaleDateString("es")} · {date.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}</Text>
                </View>
                <View style={styles.row}>
                  <Ionicons name="location-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.rowText}>{item.location_label}</Text>
                </View>
                <View style={styles.row}>
                  <Ionicons name="cash-outline" size={14} color={COLORS.gold} />
                  <Text style={[styles.rowText, { color: COLORS.gold }]}>{item.final_price.toFixed(2)}€</Text>
                </View>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.ruby} />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-clear-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.empty}>No tienes encuentros aún</Text>
              <Text style={styles.emptyHint}>Reserva uno desde el perfil de un creador</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { padding: 20 },
  title: { color: "#fff", fontSize: 32, fontWeight: "300", letterSpacing: 1 },
  subtitle: { color: COLORS.textSecondary, fontSize: 13, marginTop: 4 },
  card: { backgroundColor: COLORS.surface, borderColor: COLORS.border, borderWidth: 1, borderRadius: 16, padding: 16 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  cardName: { color: "#fff", fontSize: 18, fontWeight: "600" },
  badge: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 10, fontWeight: "600", letterSpacing: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  rowText: { color: COLORS.textSecondary, fontSize: 13 },
  emptyBox: { alignItems: "center", marginTop: 60, gap: 8 },
  empty: { color: COLORS.textPrimary, fontSize: 16 },
  emptyHint: { color: COLORS.textMuted, fontSize: 12 },
});
