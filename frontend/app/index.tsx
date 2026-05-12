import React, { useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ImageBackground, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../src/auth";
import { COLORS } from "../src/api";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Welcome() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) {
      router.replace("/(tabs)/discover");
    }
  }, [loading, user]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: COLORS.bg }]}>
        <ActivityIndicator color={COLORS.ruby} size="large" />
      </View>
    );
  }

  return (
    <ImageBackground
      source={{ uri: "https://static.prod-images.emergentagent.com/jobs/dad5e613-3144-4a6e-8c28-de64b0cf2931/images/bb0beecb693c9cfec9783963e8021c2aafe95a410c6688727e3040fa3ea1cac2.png" }}
      style={styles.bg}
      resizeMode="cover"
    >
      <View style={styles.overlay} />
      <SafeAreaView style={styles.container}>
        <View style={styles.top}>
          <Text style={styles.brand} testID="brand-title">VELLA</Text>
          <Text style={styles.tagline}>Encuentros premium para almas activas</Text>
        </View>
        <View style={styles.bottom}>
          <View style={styles.ageBadge}>
            <Text style={styles.ageBadgeText}>+18 · VERIFICADO</Text>
          </View>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.push("/(auth)/register")}
            testID="welcome-register-btn"
          >
            <Text style={styles.primaryBtnText}>Empezar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.outlineBtn}
            onPress={() => router.push("/(auth)/login")}
            testID="welcome-login-btn"
          >
            <Text style={styles.outlineBtnText}>Ya tengo cuenta</Text>
          </TouchableOpacity>
          <Text style={styles.terms}>
            Al continuar aceptas que tienes 18+ años y nuestras condiciones de uso.
          </Text>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  bg: { flex: 1, backgroundColor: COLORS.bg },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.55)" },
  container: { flex: 1, justifyContent: "space-between", paddingHorizontal: 24, paddingVertical: 40 },
  top: { marginTop: 40 },
  brand: { fontSize: 56, color: COLORS.textPrimary, fontWeight: "300", letterSpacing: 8 },
  tagline: { color: COLORS.gold, marginTop: 8, fontSize: 14, letterSpacing: 2, textTransform: "uppercase" },
  bottom: { gap: 12 },
  ageBadge: { alignSelf: "flex-start", backgroundColor: "rgba(212,175,55,0.15)", borderColor: "rgba(212,175,55,0.4)", borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6, marginBottom: 8 },
  ageBadgeText: { color: COLORS.gold, fontSize: 11, letterSpacing: 2 },
  primaryBtn: { backgroundColor: COLORS.ruby, borderRadius: 999, paddingVertical: 16, alignItems: "center" },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "600", letterSpacing: 1 },
  outlineBtn: { borderColor: "rgba(255,255,255,0.3)", borderWidth: 1, borderRadius: 999, paddingVertical: 16, alignItems: "center" },
  outlineBtnText: { color: "#fff", fontSize: 16, letterSpacing: 1 },
  terms: { color: COLORS.textMuted, fontSize: 11, textAlign: "center", marginTop: 8, lineHeight: 16 },
});
