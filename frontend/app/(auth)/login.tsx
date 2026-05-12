import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../src/auth";
import { COLORS } from "../../src/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email || !password) return Alert.alert("Falta info", "Completa email y contraseña");
    setLoading(true);
    try {
      await login(email, password);
      router.replace("/(tabs)/discover");
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => router.back()} testID="login-back-btn">
            <Ionicons name="chevron-back" color="#fff" size={28} />
          </TouchableOpacity>
          <Text style={styles.title}>Bienvenido</Text>
          <Text style={styles.subtitle}>Inicia sesión para continuar</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="tucorreo@ejemplo.com"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            testID="login-email-input"
          />

          <Text style={styles.label}>Contraseña</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
            secureTextEntry
            testID="login-password-input"
          />

          <TouchableOpacity style={styles.btn} onPress={onSubmit} disabled={loading} testID="login-submit-btn">
            <Text style={styles.btnText}>{loading ? "Entrando..." : "Iniciar sesión"}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.replace("/(auth)/register")} style={{ marginTop: 24, alignItems: "center" }} testID="login-go-register">
            <Text style={{ color: COLORS.gold }}>¿No tienes cuenta? Regístrate</Text>
          </TouchableOpacity>

          <View style={styles.demoBox}>
            <Text style={styles.demoTitle}>Demo</Text>
            <Text style={styles.demoText}>creador: luna@demo.com / demo1234</Text>
            <Text style={styles.demoText}>suscriptor: user@demo.com / demo1234</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  title: { color: "#fff", fontSize: 36, fontWeight: "300", marginTop: 32, letterSpacing: 1 },
  subtitle: { color: COLORS.textSecondary, marginTop: 8, marginBottom: 32 },
  label: { color: COLORS.textSecondary, fontSize: 12, letterSpacing: 1, textTransform: "uppercase", marginTop: 16, marginBottom: 8 },
  input: { backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1, borderRadius: 12, padding: 16, color: "#fff", fontSize: 16 },
  btn: { backgroundColor: COLORS.ruby, borderRadius: 999, paddingVertical: 16, alignItems: "center", marginTop: 32 },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "600", letterSpacing: 1 },
  demoBox: { marginTop: 32, padding: 16, borderColor: COLORS.border, borderWidth: 1, borderRadius: 12, backgroundColor: COLORS.elevated },
  demoTitle: { color: COLORS.gold, fontSize: 12, letterSpacing: 2, marginBottom: 8 },
  demoText: { color: COLORS.textSecondary, fontSize: 13 },
});
