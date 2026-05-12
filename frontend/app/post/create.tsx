import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ScrollView, Image, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter } from "expo-router";
import { api, COLORS } from "../../src/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

export default function CreatePost() {
  const router = useRouter();
  const [caption, setCaption] = useState("");
  const [media, setMedia] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<"public" | "premium">("public");
  const [loading, setLoading] = useState(false);

  const pick = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return Alert.alert("Permiso", "Necesitamos acceso a tu galería");
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true,
      quality: 0.6,
      allowsEditing: true,
    });
    if (!r.canceled && r.assets[0]?.base64) {
      setMedia(`data:image/jpeg;base64,${r.assets[0].base64}`);
    }
  };

  const submit = async () => {
    if (!media) return Alert.alert("Falta imagen");
    setLoading(true);
    try {
      await api.post("/posts", { caption, media_b64: media, media_type: "image", visibility });
      Alert.alert("¡Publicado!", "Tu contenido está visible");
      router.back();
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "No se pudo publicar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} testID="post-back-btn"><Ionicons name="close" size={28} color="#fff" /></TouchableOpacity>
          <Text style={styles.headerTitle}>Nueva publicación</Text>
          <View style={{ width: 28 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
          <TouchableOpacity style={styles.imgBox} onPress={pick} testID="post-pick-image">
            {media ? <Image source={{ uri: media }} style={{ width: "100%", height: "100%", borderRadius: 16 }} /> : (
              <View style={{ alignItems: "center", gap: 8 }}>
                <Ionicons name="image-outline" size={48} color={COLORS.textMuted} />
                <Text style={{ color: COLORS.textMuted }}>Toca para añadir imagen</Text>
              </View>
            )}
          </TouchableOpacity>

          <Text style={styles.label}>Descripción</Text>
          <TextInput value={caption} onChangeText={setCaption} multiline style={styles.input} placeholder="Cuenta algo..." placeholderTextColor={COLORS.textMuted} testID="post-caption-input" />

          <Text style={styles.label}>Visibilidad</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity style={[styles.visBtn, visibility === "public" && styles.visBtnActive]} onPress={() => setVisibility("public")} testID="post-vis-public">
              <Ionicons name="eye-outline" size={18} color={visibility === "public" ? COLORS.gold : "#fff"} />
              <Text style={[styles.visText, visibility === "public" && { color: COLORS.gold }]}>Pública (gratis)</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.visBtn, visibility === "premium" && styles.visBtnActive]} onPress={() => setVisibility("premium")} testID="post-vis-premium">
              <Ionicons name="diamond-outline" size={18} color={visibility === "premium" ? COLORS.gold : "#fff"} />
              <Text style={[styles.visText, visibility === "premium" && { color: COLORS.gold }]}>Premium</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.btn} onPress={submit} disabled={loading} testID="post-submit-btn">
            <Text style={styles.btnText}>{loading ? "Publicando..." : "Publicar"}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomColor: COLORS.border, borderBottomWidth: 1 },
  headerTitle: { color: "#fff", fontSize: 18, letterSpacing: 1 },
  imgBox: { aspectRatio: 1, backgroundColor: COLORS.elevated, borderRadius: 16, alignItems: "center", justifyContent: "center", borderColor: COLORS.border, borderWidth: 1, overflow: "hidden" },
  label: { color: COLORS.textMuted, fontSize: 11, letterSpacing: 1, textTransform: "uppercase", marginTop: 24, marginBottom: 8 },
  input: { backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1, borderRadius: 12, padding: 14, color: "#fff", minHeight: 80, textAlignVertical: "top" },
  visBtn: { flex: 1, padding: 14, borderColor: COLORS.border, borderWidth: 1, borderRadius: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8, backgroundColor: COLORS.elevated },
  visBtnActive: { borderColor: COLORS.gold, backgroundColor: "rgba(212,175,55,0.08)" },
  visText: { color: "#fff", fontWeight: "500" },
  btn: { backgroundColor: COLORS.ruby, paddingVertical: 16, borderRadius: 999, alignItems: "center", marginTop: 32 },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "600", letterSpacing: 1 },
});
