import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Alert, Switch } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../src/auth";
import { COLORS } from "../../src/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

const HAIR_OPTIONS = ["rubio", "castaño", "moreno", "pelirrojo", "otro"];
const SKIN_OPTIONS = ["clara", "mediterránea", "morena", "oscura"];
const BODY_OPTIONS = ["delgada", "atlética", "curvilínea", "robusta"];
const PLACES = ["hotel", "motel", "casa", "coche", "lugar_libre"];

export default function Register() {
  const router = useRouter();
  const { register } = useAuth();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"subscriber" | "creator">("subscriber");
  const [age18, setAge18] = useState(false);
  const [age, setAge] = useState("");
  const [city, setCity] = useState("");
  const [profession, setProfession] = useState("");
  const [education, setEducation] = useState("");
  const [language, setLanguage] = useState("");
  const [hairColor, setHairColor] = useState("");
  const [skinTone, setSkinTone] = useState("");
  const [bodyType, setBodyType] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [hasPlace, setHasPlace] = useState(false);
  const [placeTypes, setPlaceTypes] = useState<string[]>([]);
  const [availableNow, setAvailableNow] = useState(false);
  const [selfie, setSelfie] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const captureSelfie = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") return Alert.alert("Permiso", "Necesitamos acceso a la cámara para verificación selfie");
    const r = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      cameraType: ImagePicker.CameraType.front,
      base64: true,
      quality: 0.5,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!r.canceled && r.assets[0]?.base64) {
      setSelfie(`data:image/jpeg;base64,${r.assets[0].base64}`);
    }
  };

  const togglePlace = (p: string) => {
    setPlaceTypes((cur) => cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]);
  };

  const submit = async () => {
    if (!email || !password || !name) return Alert.alert("Falta", "Email, contraseña y nombre");
    if (!age18) return Alert.alert("Verificación", "Confirma que tienes 18+ años");
    const ageN = parseInt(age);
    if (isNaN(ageN) || ageN < 18 || ageN > 99) return Alert.alert("Edad inválida", "Edad debe ser 18-99");
    if (!city) return Alert.alert("Falta", "Indica tu ciudad");
    if (!selfie) return Alert.alert("Selfie obligatorio", "Captura un selfie con la cámara para verificación");
    setLoading(true);
    try {
      await register({
        email, password, display_name: name, role, age_confirmed_18: age18,
        age: ageN, city, profession, education, language,
        hair_color: hairColor, skin_tone: skinTone, body_type: bodyType,
        height_cm: heightCm ? parseInt(heightCm) : null,
        has_place: hasPlace, place_types: hasPlace ? placeTypes : [],
        available_now: availableNow, photos_b64: [],
        selfie_b64: selfie,
      });
      router.replace("/(tabs)/discover");
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "No se pudo crear");
    } finally { setLoading(false); }
  };

  const next = () => {
    if (step === 1) {
      if (!email || !password || !name) return Alert.alert("Falta", "Completa email, contraseña y nombre");
      if (!age18) return Alert.alert("Verificación", "Confirma 18+");
    }
    setStep(step + 1);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => step === 1 ? router.back() : setStep(step - 1)} testID="register-back-btn">
            <Ionicons name="chevron-back" color="#fff" size={28} />
          </TouchableOpacity>
          <Text style={styles.stepLabel}>Paso {step} de 3</Text>
          <Text style={styles.title}>{step === 1 ? "Crear cuenta" : step === 2 ? "Sobre ti" : "Preferencias"}</Text>

          {step === 1 && (
            <>
              <Text style={styles.sectionLabel}>Soy</Text>
              <View style={styles.row2}>
                <TouchableOpacity style={[styles.roleBtn, role === "subscriber" && styles.roleActive]} onPress={() => setRole("subscriber")} testID="register-role-subscriber">
                  <Ionicons name="heart-outline" size={22} color={role === "subscriber" ? COLORS.gold : "#fff"} />
                  <Text style={[styles.roleText, role === "subscriber" && { color: COLORS.gold }]}>Suscriptor</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.roleBtn, role === "creator" && styles.roleActive]} onPress={() => setRole("creator")} testID="register-role-creator">
                  <Ionicons name="star-outline" size={22} color={role === "creator" ? COLORS.gold : "#fff"} />
                  <Text style={[styles.roleText, role === "creator" && { color: COLORS.gold }]}>Creador</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>Nombre público</Text>
              <TextInput value={name} onChangeText={setName} style={styles.input} placeholder="Tu nombre" placeholderTextColor={COLORS.textMuted} testID="register-name-input" />
              <Text style={styles.label}>Email</Text>
              <TextInput value={email} onChangeText={setEmail} style={styles.input} autoCapitalize="none" keyboardType="email-address" placeholder="email" placeholderTextColor={COLORS.textMuted} testID="register-email-input" />
              <Text style={styles.label}>Contraseña</Text>
              <TextInput value={password} onChangeText={setPassword} style={styles.input} secureTextEntry placeholder="Min 6" placeholderTextColor={COLORS.textMuted} testID="register-password-input" />

              <View style={styles.switchRow}>
                <Switch value={age18} onValueChange={setAge18} trackColor={{ true: COLORS.ruby, false: "#333" }} thumbColor="#fff" testID="register-age-switch" />
                <TouchableOpacity onPress={() => setAge18(!age18)} style={{ flex: 1 }}>
                  <Text style={styles.switchLabel}>Confirmo que tengo 18+ años</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.btn} onPress={next} testID="register-next-1"><Text style={styles.btnText}>Continuar</Text></TouchableOpacity>
            </>
          )}

          {step === 2 && (
            <>
              <Text style={styles.label}>Edad (verificada con DNI)</Text>
              <TextInput value={age} onChangeText={setAge} keyboardType="numeric" style={styles.input} placeholder="25" placeholderTextColor={COLORS.textMuted} testID="register-age-input" />
              <Text style={styles.label}>Ciudad</Text>
              <TextInput value={city} onChangeText={setCity} style={styles.input} placeholder="Madrid" placeholderTextColor={COLORS.textMuted} testID="register-city-input" />
              <Text style={styles.label}>Profesión</Text>
              <TextInput value={profession} onChangeText={setProfession} style={styles.input} placeholder="Ej: Diseñador" placeholderTextColor={COLORS.textMuted} testID="register-profession-input" />
              <Text style={styles.label}>Formación</Text>
              <TextInput value={education} onChangeText={setEducation} style={styles.input} placeholder="Universitaria/Bachillerato..." placeholderTextColor={COLORS.textMuted} testID="register-education-input" />
              <Text style={styles.label}>Idiomas</Text>
              <TextInput value={language} onChangeText={setLanguage} style={styles.input} placeholder="Español, Inglés..." placeholderTextColor={COLORS.textMuted} testID="register-language-input" />

              <View style={styles.notice}>
                <Ionicons name="shield-checkmark-outline" size={16} color={COLORS.gold} />
                <Text style={styles.noticeText}>Tu perfil pasará una revisión manual para verificarse.</Text>
              </View>
              <TouchableOpacity style={styles.btn} onPress={next} testID="register-next-2"><Text style={styles.btnText}>Continuar</Text></TouchableOpacity>
            </>
          )}

          {step === 3 && (
            <>
              <Text style={styles.label}>Color de pelo {role === "creator" && "(visible en búsquedas)"}</Text>
              <View style={styles.chipRow}>
                {HAIR_OPTIONS.map((h) => (
                  <TouchableOpacity key={h} style={[styles.chip, hairColor === h && styles.chipActive]} onPress={() => setHairColor(h)} testID={`hair-${h}`}>
                    <Text style={[styles.chipText, hairColor === h && { color: COLORS.gold }]}>{h}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Tono de piel</Text>
              <View style={styles.chipRow}>
                {SKIN_OPTIONS.map((s) => (
                  <TouchableOpacity key={s} style={[styles.chip, skinTone === s && styles.chipActive]} onPress={() => setSkinTone(s)} testID={`skin-${s}`}>
                    <Text style={[styles.chipText, skinTone === s && { color: COLORS.gold }]}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Complexión</Text>
              <View style={styles.chipRow}>
                {BODY_OPTIONS.map((b) => (
                  <TouchableOpacity key={b} style={[styles.chip, bodyType === b && styles.chipActive]} onPress={() => setBodyType(b)} testID={`body-${b}`}>
                    <Text style={[styles.chipText, bodyType === b && { color: COLORS.gold }]}>{b}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Altura (cm)</Text>
              <TextInput value={heightCm} onChangeText={setHeightCm} keyboardType="numeric" style={styles.input} placeholder="170" placeholderTextColor={COLORS.textMuted} testID="register-height-input" />

              <View style={styles.switchRow}>
                <Switch value={availableNow} onValueChange={setAvailableNow} trackColor={{ true: "#4ade80", false: "#333" }} thumbColor="#fff" testID="register-available-switch" />
                <Text style={styles.switchLabel}>Disponible para encuentros inmediatos</Text>
              </View>

              <View style={styles.switchRow}>
                <Switch value={hasPlace} onValueChange={setHasPlace} trackColor={{ true: COLORS.gold, false: "#333" }} thumbColor="#fff" testID="register-hasplace-switch" />
                <Text style={styles.switchLabel}>Tengo sitio para encuentros</Text>
              </View>

              {hasPlace && (
                <>
                  <Text style={styles.label}>Tipos de sitio</Text>
                  <View style={styles.chipRow}>
                    {PLACES.map((p) => (
                      <TouchableOpacity key={p} style={[styles.chip, placeTypes.includes(p) && styles.chipActive]} onPress={() => togglePlace(p)} testID={`place-${p}`}>
                        <Text style={[styles.chipText, placeTypes.includes(p) && { color: COLORS.gold }]}>{p.replace("_", " ")}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}

              <Text style={styles.label}>Selfie de verificación (cámara)</Text>
              <TouchableOpacity style={styles.selfieBox} onPress={captureSelfie} testID="register-selfie-btn">
                {selfie ? (
                  <Image source={{ uri: selfie }} style={{ width: "100%", height: "100%", borderRadius: 100 }} />
                ) : (
                  <>
                    <Ionicons name="camera" size={32} color={COLORS.gold} />
                    <Text style={styles.selfieText}>Tocar para capturar selfie</Text>
                  </>
                )}
              </TouchableOpacity>
              <Text style={styles.selfieHint}>Tu selfie se compara con el DNI durante la revisión manual.</Text>

              <TouchableOpacity style={styles.btn} onPress={submit} disabled={loading} testID="register-submit-btn">
                <Text style={styles.btnText}>{loading ? "Creando..." : "Crear cuenta"}</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  stepLabel: { color: COLORS.gold, fontSize: 11, letterSpacing: 2, marginTop: 24 },
  title: { color: "#fff", fontSize: 32, fontWeight: "300", marginTop: 4, letterSpacing: 1 },
  sectionLabel: { color: COLORS.gold, fontSize: 11, letterSpacing: 2, marginTop: 24, marginBottom: 12 },
  row2: { flexDirection: "row", gap: 12 },
  roleBtn: { flex: 1, padding: 16, borderColor: COLORS.border, borderWidth: 1, borderRadius: 16, backgroundColor: COLORS.elevated, alignItems: "flex-start" },
  roleActive: { borderColor: COLORS.gold, backgroundColor: "rgba(212,175,55,0.08)" },
  roleText: { color: "#fff", fontWeight: "600", fontSize: 15, marginTop: 6 },
  label: { color: COLORS.textSecondary, fontSize: 11, letterSpacing: 1, textTransform: "uppercase", marginTop: 16, marginBottom: 6 },
  input: { backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1, borderRadius: 12, padding: 14, color: "#fff", fontSize: 15 },
  switchRow: { flexDirection: "row", alignItems: "center", marginTop: 16, gap: 12 },
  switchLabel: { color: COLORS.textSecondary, flex: 1, fontSize: 13 },
  btn: { backgroundColor: COLORS.ruby, borderRadius: 999, paddingVertical: 16, alignItems: "center", marginTop: 28 },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "600", letterSpacing: 1 },
  notice: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, backgroundColor: "rgba(212,175,55,0.08)", borderRadius: 10, marginTop: 16 },
  noticeText: { color: COLORS.gold, fontSize: 12, flex: 1 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1 },
  chipActive: { borderColor: COLORS.gold, backgroundColor: "rgba(212,175,55,0.08)" },
  chipText: { color: "#fff", fontSize: 13, textTransform: "capitalize" },
  selfieBox: { width: 140, height: 140, borderRadius: 70, borderColor: COLORS.gold, borderWidth: 2, borderStyle: "dashed", alignSelf: "center", alignItems: "center", justifyContent: "center", marginTop: 12, backgroundColor: COLORS.elevated, overflow: "hidden" },
  selfieText: { color: COLORS.gold, fontSize: 11, marginTop: 6, letterSpacing: 0.5, textAlign: "center", paddingHorizontal: 12 },
  selfieHint: { color: COLORS.textMuted, fontSize: 11, textAlign: "center", marginTop: 8 },
});
