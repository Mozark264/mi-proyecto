import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator, Alert, TextInput, Modal, Platform } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api, COLORS } from "../../src/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/auth";

const FALLBACK = "https://images.unsplash.com/photo-1746973486619-11183ddb1620?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1MDZ8MHwxfHNlYXJjaHwyfHxlbGVnYW50JTIwd29tYW4lMjBwb3J0cmFpdCUyMGRhcmslMjBiYWNrZ3JvdW5kfGVufDB8fHx8MTc3ODMyNzYxNHww&ixlib=rb-4.1.0&q=85";

export default function CreatorDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [creator, setCreator] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBook, setShowBook] = useState(false);
  const [bookPrice, setBookPrice] = useState("");
  const [bookLocation, setBookLocation] = useState("");
  const [bookNotes, setBookNotes] = useState("");
  const [placeType, setPlaceType] = useState<string>("hotel");
  const [placeBy, setPlaceBy] = useState<"creator" | "subscriber" | "shared">("subscriber");

  const load = useCallback(async () => {
    try {
      const [c, p, rv] = await Promise.all([
        api.get(`/creators/${id}`),
        api.get(`/creators/${id}/posts`),
        api.get(`/creators/${id}/reviews`).catch(() => ({ data: [] })),
      ]);
      setCreator(c.data);
      setPosts(p.data);
      setReviews(rv.data);
      setBookPrice(String(c.data.encounter_min_price));
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "No se pudo cargar");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const subscribe = async (tier: "free" | "premium") => {
    try {
      await api.post("/subscriptions", { creator_id: id, tier });
      Alert.alert("Listo", tier === "free" ? "Suscripción gratis activada" : "Suscripción premium activada (pago simulado)");
      load();
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "No se pudo suscribir");
    }
  };

  const bookEncounter = async () => {
    const price = parseFloat(bookPrice);
    if (isNaN(price)) return Alert.alert("Precio inválido");
    if (!bookLocation) return Alert.alert("Falta ubicación");
    try {
      const date = new Date();
      date.setDate(date.getDate() + 1);
      await api.post("/encounters", {
        creator_id: id,
        proposed_date: date.toISOString(),
        location_label: bookLocation,
        price,
        notes: bookNotes,
        place_type: placeType,
        place_provided_by: placeBy,
      });
      setShowBook(false);
      Alert.alert("¡Reservado!", "Encuentro creado. Recibirás detalles en el chat.");
      router.push("/(tabs)/encounters");
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "No se pudo reservar");
    }
  };

  if (loading || !creator) {
    return <View style={[styles.container, { alignItems: "center", justifyContent: "center" }]}><ActivityIndicator color={COLORS.ruby} /></View>;
  }

  const isMine = creator.id === user?.id;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={styles.heroBox}>
          <Image source={{ uri: creator.avatar_b64 || FALLBACK }} style={styles.hero} />
          <View style={styles.heroOverlay} />
          <SafeAreaView edges={["top"]} style={styles.heroSafe}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} testID="creator-back-btn">
              <Ionicons name="chevron-back" size={26} color="#fff" />
            </TouchableOpacity>
          </SafeAreaView>
          <View style={styles.heroBottom}>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={14} color={COLORS.gold} />
              <Text style={styles.ratingText}>{creator.rating.toFixed(1)} · {creator.reviews_count} reseñas</Text>
            </View>
            <Text style={styles.heroName}>{creator.display_name}</Text>
            <Text style={styles.heroBio}>{creator.bio}</Text>
          </View>
        </View>

        {!isMine && user?.role === "subscriber" && (
          <View style={styles.actions}>
            <TouchableOpacity style={styles.actionFree} onPress={() => subscribe("free")} testID="subscribe-free-btn">
              <Text style={styles.actionFreeText}>Seguir gratis</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionPremium} onPress={() => subscribe("premium")} testID="subscribe-premium-btn">
              <Ionicons name="diamond" size={14} color="#000" />
              <Text style={styles.actionPremiumText}>Premium {creator.premium_price}€/mes</Text>
            </TouchableOpacity>
          </View>
        )}

        {!isMine && user?.role === "subscriber" && (
          <View style={{ paddingHorizontal: 20, gap: 8 }}>
            <TouchableOpacity style={styles.bookBtn} onPress={() => setShowBook(true)} testID="book-encounter-btn">
              <Ionicons name="calendar" size={18} color="#fff" />
              <Text style={styles.bookText}>Reservar encuentro</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.bookBtn, { backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1 }]} onPress={() => router.push(`/chat/${creator.id}`)} testID="message-creator-btn">
              <Ionicons name="chatbubble-outline" size={18} color="#fff" />
              <Text style={styles.bookText}>Enviar mensaje</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.postsSection}>
          <Text style={styles.sectionTitle}>Reseñas verificadas ({reviews.length})</Text>
          {reviews.length === 0 ? <Text style={styles.empty}>Sin reseñas aún</Text> : reviews.slice(0, 5).map((r) => (
            <View key={r.encounter_id} style={styles.reviewCard}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={styles.reviewName}>{r.subscriber_name}</Text>
                <View style={{ flexDirection: "row", gap: 2 }}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Ionicons key={i} name="star" size={11} color={i < r.rating ? COLORS.gold : COLORS.textMuted} />
                  ))}
                </View>
              </View>
              {r.comment ? <Text style={styles.reviewText}>{r.comment}</Text> : null}
              <Text style={styles.reviewDate}>{new Date(r.at).toLocaleDateString("es")}</Text>
            </View>
          ))}
        </View>

        <View style={styles.postsSection}>
          <Text style={styles.sectionTitle}>Publicaciones</Text>
          <View style={styles.grid}>
            {posts.length === 0 && <Text style={styles.empty}>Aún no hay publicaciones</Text>}
            {posts.map((p) => (
              <View key={p.id} style={styles.postCard}>
                {p.is_locked ? (
                  <View style={styles.locked}>
                    <Ionicons name="lock-closed" size={28} color={COLORS.gold} />
                    <Text style={styles.lockedText}>Premium</Text>
                  </View>
                ) : p.media_b64 ? (
                  <Image source={{ uri: p.media_b64 }} style={{ width: "100%", height: "100%" }} />
                ) : (
                  <View style={styles.locked}><Text style={{ color: COLORS.textMuted }}>Sin imagen</Text></View>
                )}
                {p.visibility === "premium" && !p.is_locked && (
                  <View style={styles.premiumChip}>
                    <Ionicons name="diamond" size={10} color="#000" />
                  </View>
                )}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <Modal visible={showBook} transparent animationType="slide" onRequestClose={() => setShowBook(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reservar encuentro</Text>
            <Text style={styles.modalHint}>Rango: {creator.encounter_min_price}€ - {creator.encounter_max_price}€</Text>

            <Text style={styles.label}>Precio base (€)</Text>
            <TextInput value={bookPrice} onChangeText={setBookPrice} keyboardType="numeric" style={styles.input} placeholder="100" placeholderTextColor={COLORS.textMuted} testID="book-price-input" />

            <Text style={styles.label}>Tipo de sitio</Text>
            <View style={styles.chipRow}>
              {["hotel", "motel", "casa", "coche", "lugar_libre"].map((p) => (
                <TouchableOpacity key={p} style={[styles.chip, placeType === p && styles.chipActive]} onPress={() => setPlaceType(p)} testID={`book-place-${p}`}>
                  <Text style={[styles.chipText, placeType === p && { color: COLORS.gold }]}>{p.replace("_", " ")}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Quién aporta el sitio</Text>
            <View style={styles.chipRow}>
              {[{ k: "subscriber", l: "Yo (suscriptor)" }, { k: "creator", l: "Creador (+15%)" }, { k: "shared", l: "A acordar" }].map((p) => (
                <TouchableOpacity key={p.k} style={[styles.chip, placeBy === p.k && styles.chipActive]} onPress={() => setPlaceBy(p.k as any)} testID={`book-by-${p.k}`}>
                  <Text style={[styles.chipText, placeBy === p.k && { color: COLORS.gold }]}>{p.l}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Lugar / detalles</Text>
            <TextInput value={bookLocation} onChangeText={setBookLocation} style={styles.input} placeholder="Hotel X, calle Y" placeholderTextColor={COLORS.textMuted} testID="book-location-input" />

            <Text style={styles.label}>Notas (opcional)</Text>
            <TextInput value={bookNotes} onChangeText={setBookNotes} style={[styles.input, { height: 60 }]} multiline placeholder="Detalles" placeholderTextColor={COLORS.textMuted} testID="book-notes-input" />

            <View style={styles.priceNotice}>
              <Ionicons name="information-circle-outline" size={14} color={COLORS.gold} />
              <Text style={styles.priceNoticeText}>
                +20% si es 1ª vez con este creador (premia diversidad), +10% si repites. {placeBy === "creator" ? "+15% por aportar sitio. " : ""}Plataforma 20% del base. Suplementos van íntegros al creador.
              </Text>
            </View>

            <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: COLORS.elevated }]} onPress={() => setShowBook(false)} testID="book-cancel-btn">
                <Text style={{ color: "#fff" }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: COLORS.ruby }]} onPress={bookEncounter} testID="book-confirm-btn">
                <Text style={{ color: "#fff", fontWeight: "600" }}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  heroBox: { height: 460, position: "relative" },
  hero: { width: "100%", height: "100%" },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  heroSafe: { position: "absolute", top: 0, left: 0 },
  backBtn: { padding: 12, marginLeft: 8, marginTop: 4 },
  heroBottom: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 24 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginBottom: 10 },
  ratingText: { color: COLORS.gold, fontSize: 12, fontWeight: "600" },
  heroName: { color: "#fff", fontSize: 36, fontWeight: "300", letterSpacing: 1 },
  heroBio: { color: COLORS.textSecondary, fontSize: 14, marginTop: 8 },
  actions: { flexDirection: "row", gap: 8, padding: 20 },
  actionFree: { flex: 1, padding: 14, alignItems: "center", borderRadius: 999, borderColor: "rgba(255,255,255,0.2)", borderWidth: 1 },
  actionFreeText: { color: "#fff", fontWeight: "600" },
  actionPremium: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, padding: 14, borderRadius: 999, backgroundColor: COLORS.gold },
  actionPremiumText: { color: "#000", fontWeight: "700" },
  bookBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: COLORS.ruby, padding: 14, borderRadius: 12 },
  bookText: { color: "#fff", fontWeight: "600" },
  postsSection: { padding: 20, marginTop: 8 },
  sectionTitle: { color: COLORS.gold, fontSize: 11, letterSpacing: 2, marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  postCard: { width: "32.7%", aspectRatio: 1, backgroundColor: COLORS.elevated, borderRadius: 8, overflow: "hidden" },
  locked: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center", gap: 4, backgroundColor: COLORS.elevated },
  lockedText: { color: COLORS.gold, fontSize: 10, letterSpacing: 1 },
  premiumChip: { position: "absolute", top: 6, right: 6, backgroundColor: COLORS.gold, padding: 4, borderRadius: 999 },
  empty: { color: COLORS.textMuted, padding: 20 },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: COLORS.surface, padding: 24, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: Platform.OS === "ios" ? 40 : 24 },
  modalTitle: { color: "#fff", fontSize: 22, fontWeight: "300", letterSpacing: 1 },
  modalHint: { color: COLORS.textSecondary, fontSize: 12, marginTop: 4 },
  label: { color: COLORS.textSecondary, fontSize: 11, letterSpacing: 1, marginTop: 16, marginBottom: 6, textTransform: "uppercase" },
  input: { backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1, borderRadius: 10, padding: 12, color: "#fff" },
  modalBtn: { flex: 1, padding: 14, alignItems: "center", borderRadius: 12 },
  heroCity: { color: "#fff", fontSize: 13, marginTop: 4, opacity: 0.9 },
  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  tagText: { fontSize: 10, fontWeight: "600", letterSpacing: 0.5 },
  detailsBox: { padding: 20 },
  detailRow: { flexDirection: "row", gap: 12, marginBottom: 12 },
  detailItem: { flex: 1, padding: 12, backgroundColor: COLORS.surface, borderColor: COLORS.border, borderWidth: 1, borderRadius: 12 },
  detailLabel: { color: COLORS.textMuted, fontSize: 10, letterSpacing: 1, textTransform: "uppercase" },
  detailValue: { color: "#fff", fontSize: 13, marginTop: 2 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1 },
  chipActive: { borderColor: COLORS.gold, backgroundColor: "rgba(212,175,55,0.08)" },
  chipText: { color: "#fff", fontSize: 12, textTransform: "capitalize" },
  priceNotice: { flexDirection: "row", gap: 8, padding: 10, backgroundColor: "rgba(212,175,55,0.08)", borderRadius: 8, marginTop: 12, alignItems: "flex-start" },
  priceNoticeText: { color: COLORS.gold, fontSize: 11, flex: 1, lineHeight: 14 },
  reviewCard: { backgroundColor: COLORS.surface, borderColor: COLORS.border, borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 8 },
  reviewName: { color: "#fff", fontSize: 14, fontWeight: "600" },
  reviewText: { color: COLORS.textSecondary, fontSize: 13, marginTop: 6, lineHeight: 18 },
  reviewDate: { color: COLORS.textMuted, fontSize: 10, marginTop: 6 },
});
