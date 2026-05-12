import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, RefreshControl, ActivityIndicator, TextInput, Switch, Animated } from "react-native";
import { useRouter } from "expo-router";
import { api, COLORS } from "../../src/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/auth";
import { useT } from "../../src/i18n";

const HAIR = ["rubio", "castaño", "moreno", "pelirrojo"];
const SKIN = ["clara", "mediterránea", "morena", "oscura"];
const BODY = ["delgada", "atlética", "curvilínea", "robusta"];

const PORTRAITS = [
  "https://images.unsplash.com/photo-1746973486619-11183ddb1620?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1MDZ8MHwxfHNlYXJjaHwyfHxlbGVnYW50JTIwd29tYW4lMjBwb3J0cmFpdCUyMGRhcmslMjBiYWNrZ3JvdW5kfGVufDB8fHx8MTc3ODMyNzYxNHww&ixlib=rb-4.1.0&q=85",
  "https://images.unsplash.com/photo-1746973506116-7a11e7de61ad?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1MDZ8MHwxfHNlYXJjaHwxfHxlbGVnYW50JTIwd29tYW4lMjBwb3J0cmFpdCUyMGRhcmslMjBiYWNrZ3JvdW5kfGVufDB8fHx8MTc3ODMyNzYxNHww&ixlib=rb-4.1.0&q=85",
  "https://images.unsplash.com/photo-1683965831422-84e27e984084?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzV8MHwxfHNlYXJjaHwyfHxoYW5kc29tZSUyMG1hbiUyMHBvcnRyYWl0JTIwZGFyayUyMGJhY2tncm91bmR8ZW58MHx8fHwxNzc4MzI3NjE0fDA&ixlib=rb-4.1.0&q=85",
];

export default function Discover() {
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useT();
  const [creators, setCreators] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Filters
  const [city, setCity] = useState("");
  const [minAge, setMinAge] = useState("");
  const [maxAge, setMaxAge] = useState("");
  const [hair, setHair] = useState("");
  const [skin, setSkin] = useState("");
  const [body, setBody] = useState("");
  const [hasPlace, setHasPlace] = useState(false);
  const [availableNow, setAvailableNow] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const activeFiltersCount = [city, minAge, maxAge, hair, skin, body, hasPlace, availableNow, verifiedOnly].filter(Boolean).length;

  const load = useCallback(async () => {
    try {
      const params: any = {};
      if (city) params.city = city;
      if (minAge) params.min_age = minAge;
      if (maxAge) params.max_age = maxAge;
      if (hair) params.hair_color = hair;
      if (skin) params.skin_tone = skin;
      if (body) params.body_type = body;
      if (hasPlace) params.has_place = true;
      if (availableNow) params.available_now = true;
      if (verifiedOnly) params.verified_only = true;
      const r = await api.get("/creators", { params });
      setCreators(r.data);
    } finally { setLoading(false); setRefreshing(false); }
  }, [city, minAge, maxAge, hair, skin, body, hasPlace, availableNow, verifiedOnly]);

  useEffect(() => { load(); }, []);

  const applyFilters = () => { setFiltersOpen(false); load(); };
  const resetFilters = () => {
    setCity(""); setMinAge(""); setMaxAge(""); setHair(""); setSkin(""); setBody("");
    setHasPlace(false); setAvailableNow(false); setVerifiedOnly(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greet}>{t("hello")}, {user?.display_name?.split(" ")[0]}</Text>
          <Text style={styles.title}>{t("discover")}</Text>
        </View>
        <TouchableOpacity
          style={styles.filterToggle}
          onPress={() => setFiltersOpen(!filtersOpen)}
          testID="discover-filters-toggle"
        >
          <Ionicons name="options-outline" size={22} color={activeFiltersCount > 0 ? COLORS.gold : "#fff"} />
          {activeFiltersCount > 0 && (
            <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{activeFiltersCount}</Text></View>
          )}
        </TouchableOpacity>
      </View>

      {filtersOpen && (
        <View style={styles.filtersPanel}>
          <View style={styles.filtersHead}>
            <Text style={styles.filtersTitle}>{t("filters")}</Text>
            <TouchableOpacity onPress={resetFilters} testID="discover-filters-reset"><Text style={styles.resetTxt}>{t("clear")}</Text></TouchableOpacity>
          </View>

          <Text style={styles.flbl}>{t("city")}</Text>
          <TextInput value={city} onChangeText={setCity} style={styles.finput} placeholder="Madrid, Barcelona..." placeholderTextColor={COLORS.textMuted} testID="discover-city-input" />

          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.flbl}>{t("min_age")}</Text>
              <TextInput value={minAge} onChangeText={setMinAge} keyboardType="numeric" style={styles.finput} placeholder="18" placeholderTextColor={COLORS.textMuted} testID="discover-min-age" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.flbl}>{t("max_age")}</Text>
              <TextInput value={maxAge} onChangeText={setMaxAge} keyboardType="numeric" style={styles.finput} placeholder="99" placeholderTextColor={COLORS.textMuted} testID="discover-max-age" />
            </View>
          </View>

          <Text style={styles.flbl}>{t("hair_color")}</Text>
          <View style={styles.chipsRow}>
            {HAIR.map((h) => (
              <TouchableOpacity key={h} style={[styles.chip, hair === h && styles.chipOn]} onPress={() => setHair(hair === h ? "" : h)} testID={`flt-hair-${h}`}>
                <Text style={[styles.chipTxt, hair === h && { color: COLORS.gold }]}>{h}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.flbl}>{t("skin_tone")}</Text>
          <View style={styles.chipsRow}>
            {SKIN.map((s) => (
              <TouchableOpacity key={s} style={[styles.chip, skin === s && styles.chipOn]} onPress={() => setSkin(skin === s ? "" : s)} testID={`flt-skin-${s}`}>
                <Text style={[styles.chipTxt, skin === s && { color: COLORS.gold }]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.flbl}>{t("body_type")}</Text>
          <View style={styles.chipsRow}>
            {BODY.map((b) => (
              <TouchableOpacity key={b} style={[styles.chip, body === b && styles.chipOn]} onPress={() => setBody(body === b ? "" : b)} testID={`flt-body-${b}`}>
                <Text style={[styles.chipTxt, body === b && { color: COLORS.gold }]}>{b}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.swRow}><Switch value={availableNow} onValueChange={setAvailableNow} trackColor={{ true: "#4ade80", false: "#333" }} thumbColor="#fff" testID="flt-available" /><Text style={styles.swLbl}>{t("available_now")}</Text></View>
          <View style={styles.swRow}><Switch value={hasPlace} onValueChange={setHasPlace} trackColor={{ true: COLORS.gold, false: "#333" }} thumbColor="#fff" testID="flt-place" /><Text style={styles.swLbl}>{t("has_place")}</Text></View>
          <View style={styles.swRow}><Switch value={verifiedOnly} onValueChange={setVerifiedOnly} trackColor={{ true: COLORS.ruby, false: "#333" }} thumbColor="#fff" testID="flt-verified" /><Text style={styles.swLbl}>{t("verified_only")}</Text></View>

          <TouchableOpacity style={styles.applyBtn} onPress={applyFilters} testID="discover-apply-filters">
            <Ionicons name="search" size={16} color="#fff" />
            <Text style={styles.applyTxt}>{t("search")}</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? <ActivityIndicator color={COLORS.ruby} style={{ marginTop: 60 }} /> : (
        <FlatList
          data={creators}
          numColumns={2}
          keyExtractor={(it) => it.id}
          columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
          contentContainerStyle={{ paddingBottom: 40, gap: 12, paddingTop: 8 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.ruby} />}
          renderItem={({ item, index }) => (
            <TouchableOpacity style={styles.card} onPress={() => router.push(`/creator/${item.id}`)} testID={`creator-card-${item.id}`} activeOpacity={0.85}>
              <Image source={{ uri: item.avatar_b64 || PORTRAITS[index % PORTRAITS.length] }} style={styles.cardImg} />
              <View style={styles.gradient} />
              <View style={styles.cardOverlay}>
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={11} color={COLORS.gold} />
                  <Text style={styles.ratingText}>{item.rating.toFixed(1)}</Text>
                  {item.verification_status === "verified" && <Ionicons name="checkmark-circle" size={11} color="#4ade80" />}
                </View>
                <Text style={styles.cardName} numberOfLines={1}>{item.display_name}{item.age ? `, ${item.age}` : ""}</Text>
                <Text style={styles.cardBio} numberOfLines={1}>{item.city}</Text>
                <Text style={styles.priceTag}>{item.encounter_min_price}€-{item.encounter_max_price}€</Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={<Text style={styles.empty}>{t("no_results")}</Text>}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: "row", alignItems: "center", padding: 20, paddingBottom: 12 },
  greet: { color: COLORS.textSecondary, fontSize: 13, letterSpacing: 1 },
  title: { color: "#fff", fontSize: 32, fontWeight: "300", letterSpacing: 1 },
  filterToggle: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1, alignItems: "center", justifyContent: "center", position: "relative" },
  filterBadge: { position: "absolute", top: -4, right: -4, backgroundColor: COLORS.ruby, borderRadius: 999, minWidth: 18, height: 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  filterBadgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  filtersPanel: { marginHorizontal: 16, padding: 16, backgroundColor: COLORS.surface, borderRadius: 16, borderColor: COLORS.gold, borderWidth: 1, marginBottom: 8 },
  filtersHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  filtersTitle: { color: COLORS.gold, fontSize: 12, letterSpacing: 2 },
  resetTxt: { color: COLORS.textSecondary, fontSize: 12 },
  flbl: { color: COLORS.textMuted, fontSize: 10, letterSpacing: 1, marginTop: 12, marginBottom: 6, textTransform: "uppercase" },
  finput: { backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1, borderRadius: 10, padding: 10, color: "#fff", fontSize: 13 },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1 },
  chipOn: { borderColor: COLORS.gold, backgroundColor: "rgba(212,175,55,0.08)" },
  chipTxt: { color: "#fff", fontSize: 11, textTransform: "capitalize" },
  swRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  swLbl: { color: COLORS.textSecondary, flex: 1, fontSize: 13 },
  applyBtn: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, backgroundColor: COLORS.ruby, padding: 12, borderRadius: 999, marginTop: 16 },
  applyTxt: { color: "#fff", fontWeight: "600", letterSpacing: 1 },
  card: { flex: 1, height: 240, borderRadius: 18, overflow: "hidden", backgroundColor: COLORS.surface, borderColor: COLORS.border, borderWidth: 1 },
  cardImg: { width: "100%", height: "100%", position: "absolute" },
  gradient: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.35)" },
  cardOverlay: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 10 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, marginBottom: 6 },
  ratingText: { color: COLORS.gold, fontSize: 11, fontWeight: "600" },
  cardName: { color: "#fff", fontSize: 16, fontWeight: "600" },
  cardBio: { color: COLORS.textSecondary, fontSize: 11, marginTop: 1 },
  priceTag: { color: COLORS.gold, fontSize: 11, fontWeight: "600", marginTop: 4 },
  empty: { color: COLORS.textMuted, textAlign: "center", marginTop: 60 },
});
