import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, Image, KeyboardAvoidingView, Platform, Switch } from "react-native";
import { useRouter } from "expo-router";
import { api, COLORS } from "../src/api";
import { useAuth } from "../src/auth";
import { useT } from "../src/i18n";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

export default function EditProfile() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const { t } = useT();
  const [bio, setBio] = useState(user?.bio || "");
  const [city, setCity] = useState(user?.city || "");
  const [profession, setProfession] = useState(user?.profession || "");
  const [education, setEducation] = useState(user?.education || "");
  const [language, setLanguage] = useState(user?.language || "");
  const [hairColor, setHairColor] = useState(user?.hair_color || "");
  const [skinTone, setSkinTone] = useState(user?.skin_tone || "");
  const [bodyType, setBodyType] = useState(user?.body_type || "");
  const [heightCm, setHeightCm] = useState(user?.height_cm ? String(user.height_cm) : "");
  const [hasPlace, setHasPlace] = useState(user?.has_place || false);
  const [availableNow, setAvailableNow] = useState(user?.available_now || false);
  const [premiumPrice, setPremiumPrice] = useState(String(user?.premium_price || 0));
  const [encMin, setEncMin] = useState(String(user?.encounter_min_price || 50));
  const [encMax, setEncMax] = useState(String(user?.encounter_max_price || 500));
  const [avatar, setAvatar] = useState<string | null>(user?.avatar_b64 || null);
  const [photos, setPhotos] = useState<string[]>(user?.photos_b64 || []);
  const [saving, setSaving] = useState(false);

  const pickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return Alert.alert("Permission");
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, base64: true, quality: 0.5, allowsEditing: true, aspect: [1, 1] });
    if (!r.canceled && r.assets[0]?.base64) setAvatar(`data:image/jpeg;base64,${r.assets[0].base64}`);
  };

  const addPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, base64: true, quality: 0.5 });
    if (!r.canceled && r.assets[0]?.base64) setPhotos([...photos, `data:image/jpeg;base64,${r.assets[0].base64}`]);
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload: any = {
        bio, city, profession, education, language,
        hair_color: hairColor, skin_tone: skinTone, body_type: bodyType,
        height_cm: heightCm ? parseInt(heightCm) : null,
        has_place: hasPlace, available_now: availableNow,
        avatar_b64: avatar, photos_b64: photos,
      };
      if (user?.role === "creator") {
        payload.premium_price = parseFloat(premiumPrice);
        payload.encounter_min_price = parseFloat(encMin);
        payload.encounter_max_price = parseFloat(encMax);
      }
      await api.put("/auth/me", payload);
      await refresh();
      Alert.alert(t("saved"));
      router.back();
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "Error");
    } finally { setSaving(false); }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} testID="edit-back"><Ionicons name="chevron-back" size={26} color="#fff" /></TouchableOpacity>
        <Text style={styles.headerTitle}>{t("edit_profile")}</Text>
        <TouchableOpacity onPress={save} disabled={saving} testID="edit-save">
          <Text style={[styles.saveTxt, saving && { opacity: 0.5 }]}>{saving ? t("saving") : t("save")}</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
          <TouchableOpacity style={styles.avatarBox} onPress={pickAvatar} testID="edit-avatar">
            {avatar ? <Image source={{ uri: avatar }} style={{ width: "100%", height: "100%", borderRadius: 60 }} /> : <Ionicons name="camera" size={32} color={COLORS.gold} />}
          </TouchableOpacity>

          <Text style={styles.lbl}>{t("bio")}</Text>
          <TextInput value={bio} onChangeText={setBio} multiline style={[styles.input, { height: 80 }]} placeholderTextColor={COLORS.textMuted} testID="edit-bio" />

          <Text style={styles.lbl}>{t("city")}</Text>
          <TextInput value={city} onChangeText={setCity} style={styles.input} placeholderTextColor={COLORS.textMuted} testID="edit-city" />
          <Text style={styles.lbl}>{t("profession")}</Text>
          <TextInput value={profession} onChangeText={setProfession} style={styles.input} placeholderTextColor={COLORS.textMuted} testID="edit-profession" />
          <Text style={styles.lbl}>{t("education")}</Text>
          <TextInput value={education} onChangeText={setEducation} style={styles.input} placeholderTextColor={COLORS.textMuted} testID="edit-education" />
          <Text style={styles.lbl}>{t("languages")}</Text>
          <TextInput value={language} onChangeText={setLanguage} style={styles.input} placeholderTextColor={COLORS.textMuted} testID="edit-languages" />

          <Text style={styles.lbl}>{t("hair_color")}</Text>
          <TextInput value={hairColor} onChangeText={setHairColor} style={styles.input} placeholderTextColor={COLORS.textMuted} testID="edit-hair" />
          <Text style={styles.lbl}>{t("skin_tone")}</Text>
          <TextInput value={skinTone} onChangeText={setSkinTone} style={styles.input} placeholderTextColor={COLORS.textMuted} testID="edit-skin" />
          <Text style={styles.lbl}>{t("body_type")}</Text>
          <TextInput value={bodyType} onChangeText={setBodyType} style={styles.input} placeholderTextColor={COLORS.textMuted} testID="edit-body" />
          <Text style={styles.lbl}>{t("height")}</Text>
          <TextInput value={heightCm} onChangeText={setHeightCm} keyboardType="numeric" style={styles.input} placeholderTextColor={COLORS.textMuted} testID="edit-height" />

          <View style={styles.swRow}><Switch value={availableNow} onValueChange={setAvailableNow} trackColor={{ true: "#4ade80", false: "#333" }} thumbColor="#fff" testID="edit-avail" /><Text style={styles.swLbl}>{t("available_now")}</Text></View>
          <View style={styles.swRow}><Switch value={hasPlace} onValueChange={setHasPlace} trackColor={{ true: COLORS.gold, false: "#333" }} thumbColor="#fff" testID="edit-place" /><Text style={styles.swLbl}>{t("has_place")}</Text></View>

          {user?.role === "creator" && (
            <>
              <Text style={[styles.lbl, { color: COLORS.gold, marginTop: 24 }]}>{t("premium_price")}</Text>
              <TextInput value={premiumPrice} onChangeText={setPremiumPrice} keyboardType="numeric" style={styles.input} testID="edit-premium-price" />
              <Text style={styles.lbl}>{t("encounter_min")}</Text>
              <TextInput value={encMin} onChangeText={setEncMin} keyboardType="numeric" style={styles.input} testID="edit-enc-min" />
              <Text style={styles.lbl}>{t("encounter_max")}</Text>
              <TextInput value={encMax} onChangeText={setEncMax} keyboardType="numeric" style={styles.input} testID="edit-enc-max" />
            </>
          )}

          <Text style={[styles.lbl, { marginTop: 24 }]}>{t("photos")}</Text>
          <View style={styles.photosRow}>
            {photos.map((p, i) => (
              <View key={i} style={styles.photo}>
                <Image source={{ uri: p }} style={{ width: "100%", height: "100%" }} />
                <TouchableOpacity style={styles.photoX} onPress={() => setPhotos(photos.filter((_, j) => j !== i))} testID={`edit-photo-rm-${i}`}>
                  <Ionicons name="close" size={14} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity style={styles.photoAdd} onPress={addPhoto} testID="edit-add-photo">
              <Ionicons name="add" size={28} color={COLORS.gold} />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomColor: COLORS.border, borderBottomWidth: 1 },
  headerTitle: { color: "#fff", fontSize: 18, letterSpacing: 1 },
  saveTxt: { color: COLORS.gold, fontSize: 14, fontWeight: "600" },
  avatarBox: { width: 120, height: 120, borderRadius: 60, alignSelf: "center", backgroundColor: COLORS.elevated, alignItems: "center", justifyContent: "center", borderColor: COLORS.gold, borderWidth: 2, borderStyle: "dashed", overflow: "hidden", marginBottom: 16 },
  lbl: { color: COLORS.textMuted, fontSize: 11, letterSpacing: 1, marginTop: 14, marginBottom: 6, textTransform: "uppercase" },
  input: { backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1, borderRadius: 10, padding: 12, color: "#fff", fontSize: 14 },
  swRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16 },
  swLbl: { color: COLORS.textSecondary, flex: 1, fontSize: 13 },
  photosRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  photo: { width: 80, height: 80, borderRadius: 10, overflow: "hidden", position: "relative" },
  photoX: { position: "absolute", top: 4, right: 4, backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 12, padding: 4 },
  photoAdd: { width: 80, height: 80, borderRadius: 10, backgroundColor: COLORS.elevated, alignItems: "center", justifyContent: "center", borderColor: COLORS.border, borderWidth: 1, borderStyle: "dashed" },
});
