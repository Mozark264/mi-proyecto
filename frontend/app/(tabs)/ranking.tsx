import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { api, COLORS } from "../../src/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

const PORTRAITS = [
  "https://images.unsplash.com/photo-1746973486619-11183ddb1620?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1MDZ8MHwxfHNlYXJjaHwyfHxlbGVnYW50JTIwd29tYW4lMjBwb3J0cmFpdCUyMGRhcmslMjBiYWNrZ3JvdW5kfGVufDB8fHx8MTc3ODMyNzYxNHww&ixlib=rb-4.1.0&q=85",
  "https://images.unsplash.com/photo-1746973506116-7a11e7de61ad?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1MDZ8MHwxfHNlYXJjaHwxfHxlbGVnYW50JTIwd29tYW4lMjBwb3J0cmFpdCUyMGRhcmslMjBiYWNrZ3JvdW5kfGVufDB8fHx8MTc3ODMyNzYxNHww&ixlib=rb-4.1.0&q=85",
  "https://images.unsplash.com/photo-1683965831422-84e27e984084?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzV8MHwxfHNlYXJjaHwyfHxoYW5kc29tZSUyMG1hbiUyMHBvcnRyYWl0JTIwZGFyayUyMGJhY2tncm91bmR8ZW58MHx8fHwxNzc4MzI3NjE0fDA&ixlib=rb-4.1.0&q=85",
];

const SORTS = [
  { k: "rating", l: "Mejor valorados", icon: "star" },
  { k: "encounters", l: "Más encuentros", icon: "calendar" },
  { k: "unique", l: "Más diversos", icon: "people" },
];

export default function Ranking() {
  const router = useRouter();
  const [sortBy, setSortBy] = useState("rating");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.get("/creators", { params: { sort_by: sortBy, verified_only: true } });
      setItems(r.data);
    } finally { setLoading(false); setRefreshing(false); }
  }, [sortBy]);

  useEffect(() => { load(); }, [load]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Ranking</Text>
        <Text style={styles.subtitle}>Los mejores de Vella</Text>
      </View>

      <View style={styles.sortRow}>
        {SORTS.map((s) => (
          <TouchableOpacity
            key={s.k}
            style={[styles.sortChip, sortBy === s.k && styles.sortActive]}
            onPress={() => setSortBy(s.k)}
            testID={`ranking-sort-${s.k}`}
          >
            <Ionicons name={s.icon as any} size={14} color={sortBy === s.k ? COLORS.gold : COLORS.textSecondary} />
            <Text style={[styles.sortText, sortBy === s.k && { color: COLORS.gold }]}>{s.l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? <ActivityIndicator color={COLORS.ruby} style={{ marginTop: 40 }} /> : (
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.ruby} />}
        >
          {items.map((c, idx) => (
            <TouchableOpacity
              key={c.id}
              style={[styles.row, idx === 0 && styles.rowGold]}
              onPress={() => router.push(`/creator/${c.id}`)}
              testID={`ranking-row-${c.id}`}
            >
              <View style={styles.rank}>
                <Text style={[styles.rankN, idx < 3 && { color: COLORS.gold }]}>{idx + 1}</Text>
                {idx === 0 && <Ionicons name="trophy" size={16} color={COLORS.gold} />}
              </View>
              <Image source={{ uri: c.avatar_b64 || PORTRAITS[idx % PORTRAITS.length] }} style={styles.avatar} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Text style={styles.name}>{c.display_name}</Text>
                  {c.verification_status === "verified" && <Ionicons name="checkmark-circle" size={12} color="#4ade80" />}
                </View>
                <Text style={styles.city}>{c.city} · {c.age} años</Text>
                <View style={styles.stats}>
                  <View style={styles.stat}><Ionicons name="star" size={11} color={COLORS.gold} /><Text style={styles.statTxt}>{c.rating.toFixed(1)}</Text></View>
                  <View style={styles.stat}><Ionicons name="people-outline" size={11} color={COLORS.textSecondary} /><Text style={styles.statTxt}>{c.subscribers_count || 0} subs</Text></View>
                  <View style={styles.stat}><Ionicons name="calendar-outline" size={11} color={COLORS.textSecondary} /><Text style={styles.statTxt}>{c.encounters_this_month || 0}/mes</Text></View>
                </View>
              </View>
              {sortBy === "unique" && (
                <View style={styles.badge}>
                  <Text style={styles.badgeN}>{c.unique_partners || 0}</Text>
                  <Text style={styles.badgeL}>únicos</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
          {items.length === 0 && <Text style={styles.empty}>Sin datos aún</Text>}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { padding: 20 },
  title: { color: "#fff", fontSize: 32, fontWeight: "300", letterSpacing: 1 },
  subtitle: { color: COLORS.textSecondary, fontSize: 13, marginTop: 4 },
  sortRow: { flexDirection: "row", paddingHorizontal: 20, gap: 6, marginBottom: 8 },
  sortChip: { flexDirection: "row", gap: 6, alignItems: "center", paddingHorizontal: 10, paddingVertical: 8, borderRadius: 999, backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1 },
  sortActive: { borderColor: COLORS.gold, backgroundColor: "rgba(212,175,55,0.08)" },
  sortText: { color: COLORS.textSecondary, fontSize: 11, letterSpacing: 0.5 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, backgroundColor: COLORS.surface, borderColor: COLORS.border, borderWidth: 1, borderRadius: 14, marginBottom: 10 },
  rowGold: { borderColor: COLORS.gold, backgroundColor: "rgba(212,175,55,0.05)" },
  rank: { width: 36, alignItems: "center", gap: 2 },
  rankN: { color: COLORS.textPrimary, fontSize: 22, fontWeight: "300" },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  name: { color: "#fff", fontSize: 15, fontWeight: "600" },
  city: { color: COLORS.textMuted, fontSize: 11, marginTop: 1 },
  stats: { flexDirection: "row", gap: 10, marginTop: 6 },
  stat: { flexDirection: "row", alignItems: "center", gap: 3 },
  statTxt: { color: COLORS.textSecondary, fontSize: 11 },
  badge: { alignItems: "center", paddingHorizontal: 10, paddingVertical: 6, backgroundColor: "rgba(139,0,0,0.3)", borderRadius: 10, borderColor: COLORS.ruby, borderWidth: 1 },
  badgeN: { color: "#fff", fontSize: 16, fontWeight: "700" },
  badgeL: { color: COLORS.textMuted, fontSize: 9, letterSpacing: 1 },
  empty: { color: COLORS.textMuted, textAlign: "center", marginTop: 40 },
});
