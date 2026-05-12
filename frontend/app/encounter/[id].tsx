import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, TextInput, Modal, Platform } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api, COLORS } from "../../src/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/auth";
import * as Location from "expo-location";

export default function EncounterDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [enc, setEnc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showReview, setShowReview] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await api.get(`/encounters/${id}`);
      setEnc(r.data);
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "No se pudo cargar");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const checkin = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      let lat = 40.4168, lng = -3.7038; // Madrid fallback
      if (status === "granted") {
        const pos = await Location.getCurrentPositionAsync({});
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } else {
        Alert.alert("Aviso", "Permiso de ubicación denegado, usando ubicación demo");
      }
      const r = await api.post(`/encounters/${id}/checkin`, { lat, lng });
      setEnc(r.data);
      if (r.data.status === "verified") {
        Alert.alert("¡Verificado!", "Encuentro confirmado. El creador recibe el pago.");
      } else if (r.data.distance_m !== undefined && r.data.distance_m > 100) {
        Alert.alert("Demasiado lejos", `Estáis a ${Math.round(r.data.distance_m)}m. Acercaos a menos de 100m.`);
      } else {
        Alert.alert("Check-in OK", "Esperando que la otra parte haga check-in.");
      }
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "Error en check-in");
    }
  };

  const submitReview = async () => {
    try {
      await api.post(`/encounters/${id}/review`, { rating, comment });
      setShowReview(false);
      Alert.alert("Gracias", "Reseña enviada");
      load();
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "No se pudo enviar la reseña");
    }
  };

  if (loading || !enc) {
    return <View style={[styles.container, { alignItems: "center", justifyContent: "center" }]}><ActivityIndicator color={COLORS.ruby} /></View>;
  }

  const isCreator = enc.creator_id === user?.id;
  const myCheckin = isCreator ? enc.checkin_creator : enc.checkin_subscriber;
  const otherCheckin = isCreator ? enc.checkin_subscriber : enc.checkin_creator;
  const myReview = isCreator ? enc.review_by_creator : enc.review_by_subscriber;
  const date = new Date(enc.proposed_date);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} testID="enc-back-btn"><Ionicons name="chevron-back" size={26} color="#fff" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Encuentro</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <View style={styles.card}>
          <Text style={styles.label}>Con</Text>
          <Text style={styles.value}>{isCreator ? enc.subscriber_name : enc.creator_name}</Text>

          <Text style={styles.label}>Cuándo</Text>
          <Text style={styles.value}>{date.toLocaleDateString("es")} · {date.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}</Text>

          <Text style={styles.label}>Lugar</Text>
          <Text style={styles.value}>{enc.location_label}</Text>

          <Text style={styles.label}>Precio final</Text>
          <Text style={[styles.value, { color: COLORS.gold, fontSize: 24 }]}>{enc.final_price.toFixed(2)}€</Text>
          {enc.discount_pct > 0 && (
            <Text style={styles.discount}>Descuento fidelidad aplicado: -{Math.round(enc.discount_pct * 100)}%</Text>
          )}

          {enc.notes ? <><Text style={styles.label}>Notas</Text><Text style={styles.value}>{enc.notes}</Text></> : null}
        </View>

        <View style={styles.statusBox}>
          <Text style={styles.sectionLabel}>Estado: {enc.status.toUpperCase()}</Text>
          <View style={styles.checkRow}>
            <Ionicons name={myCheckin ? "checkmark-circle" : "ellipse-outline"} size={18} color={myCheckin ? "#4ade80" : COLORS.textMuted} />
            <Text style={styles.checkText}>Tu check-in {myCheckin ? "OK" : "pendiente"}</Text>
          </View>
          <View style={styles.checkRow}>
            <Ionicons name={otherCheckin ? "checkmark-circle" : "ellipse-outline"} size={18} color={otherCheckin ? "#4ade80" : COLORS.textMuted} />
            <Text style={styles.checkText}>{isCreator ? "Suscriptor" : "Creador"} {otherCheckin ? "ha hecho check-in" : "pendiente"}</Text>
          </View>

          {!myCheckin && enc.status !== "verified" && enc.status !== "reviewed" && (
            <TouchableOpacity style={styles.btn} onPress={checkin} testID="checkin-btn">
              <Ionicons name="location" size={18} color="#fff" />
              <Text style={styles.btnText}>Hacer check-in GPS</Text>
            </TouchableOpacity>
          )}
        </View>

        {(enc.status === "verified" || enc.status === "reviewed" || (myCheckin && otherCheckin)) && !myReview && (
          <TouchableOpacity style={[styles.btn, { backgroundColor: COLORS.gold, marginTop: 16 }]} onPress={() => setShowReview(true)} testID="leave-review-btn">
            <Ionicons name="star" size={18} color="#000" />
            <Text style={[styles.btnText, { color: "#000" }]}>Dejar reseña</Text>
          </TouchableOpacity>
        )}

        {myReview && (
          <View style={[styles.card, { marginTop: 12 }]}>
            <Text style={styles.label}>Tu reseña</Text>
            <View style={{ flexDirection: "row", gap: 4 }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Ionicons key={i} name="star" size={16} color={i < myReview.rating ? COLORS.gold : COLORS.textMuted} />
              ))}
            </View>
            {myReview.comment ? <Text style={[styles.value, { fontSize: 13 }]}>{myReview.comment}</Text> : null}
          </View>
        )}
      </ScrollView>

      <Modal visible={showReview} transparent animationType="slide" onRequestClose={() => setShowReview(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Tu reseña</Text>
            <Text style={styles.label}>Puntuación</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <TouchableOpacity key={n} onPress={() => setRating(n)} testID={`rating-${n}`}>
                  <Ionicons name="star" size={32} color={n <= rating ? COLORS.gold : COLORS.textMuted} />
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>Comentario</Text>
            <TextInput value={comment} onChangeText={setComment} style={[styles.input, { height: 80 }]} multiline placeholder="¿Cómo fue?" placeholderTextColor={COLORS.textMuted} testID="review-comment-input" />
            <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: COLORS.elevated }]} onPress={() => setShowReview(false)}><Text style={{ color: "#fff" }}>Cancelar</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: COLORS.ruby }]} onPress={submitReview} testID="review-submit-btn"><Text style={{ color: "#fff", fontWeight: "600" }}>Enviar</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomColor: COLORS.border, borderBottomWidth: 1 },
  headerTitle: { color: "#fff", fontSize: 18, letterSpacing: 1 },
  card: { backgroundColor: COLORS.surface, borderColor: COLORS.border, borderWidth: 1, borderRadius: 16, padding: 16 },
  label: { color: COLORS.textMuted, fontSize: 11, letterSpacing: 1, textTransform: "uppercase", marginTop: 12 },
  value: { color: "#fff", fontSize: 16, marginTop: 4 },
  discount: { color: COLORS.gold, fontSize: 12, marginTop: 4 },
  statusBox: { marginTop: 16, padding: 16, backgroundColor: COLORS.surface, borderRadius: 16, borderColor: COLORS.border, borderWidth: 1 },
  sectionLabel: { color: COLORS.gold, fontSize: 11, letterSpacing: 2, marginBottom: 12 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  checkText: { color: COLORS.textSecondary, fontSize: 13 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: COLORS.ruby, padding: 14, borderRadius: 12, marginTop: 16 },
  btnText: { color: "#fff", fontWeight: "600" },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: COLORS.surface, padding: 24, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: Platform.OS === "ios" ? 40 : 24 },
  modalTitle: { color: "#fff", fontSize: 22, fontWeight: "300", letterSpacing: 1 },
  input: { backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1, borderRadius: 10, padding: 12, color: "#fff", marginTop: 8 },
  modalBtn: { flex: 1, padding: 14, alignItems: "center", borderRadius: 12 },
});
