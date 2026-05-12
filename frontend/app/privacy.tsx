import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { COLORS } from "../src/api";
import { useT } from "../src/i18n";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

export default function Privacy() {
  const router = useRouter();
  const { t } = useT();
  return (
    <SafeAreaView style={s.c}>
      <View style={s.h}>
        <TouchableOpacity onPress={() => router.back()} testID="privacy-back"><Ionicons name="chevron-back" size={26} color="#fff" /></TouchableOpacity>
        <Text style={s.ht}>{t("privacy")}</Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <Text style={s.h1}>Privacy Policy</Text>
        <Text style={s.p}>Last updated: 2026</Text>
        <Text style={s.h2}>Data we collect</Text>
        <Text style={s.p}>Email, password (hashed), profile (name, age, city, profession, physical traits, photos), DNI image, selfie, GPS check-ins, messages, transactions.</Text>
        <Text style={s.h2}>How we use it</Text>
        <Text style={s.p}>To verify identity, match users with relevant creators, process payments, and ensure platform safety. We do NOT sell data to third parties.</Text>
        <Text style={s.h2}>AI moderation</Text>
        <Text style={s.p}>Texts (bios, posts, messages, reviews) are analyzed by Claude AI to detect illegal content. No personal identifiers are included in AI prompts.</Text>
        <Text style={s.h2}>Encryption</Text>
        <Text style={s.p}>Passwords hashed with bcrypt. Data in transit via HTTPS. Sensitive media (DNI, selfie) accessible only to verification staff.</Text>
        <Text style={s.h2}>Your rights (GDPR)</Text>
        <Text style={s.p}>You can request access, rectification, deletion, or portability of your data at privacy@vella.app. Account deletion removes all personal data within 30 days.</Text>
        <Text style={s.h2}>Cookies & tracking</Text>
        <Text style={s.p}>Mobile only. JWT token stored locally. Anonymous usage analytics for product improvements (no third-party trackers).</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.bg },
  h: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomColor: COLORS.border, borderBottomWidth: 1 },
  ht: { color: "#fff", fontSize: 18 },
  h1: { color: "#fff", fontSize: 24, fontWeight: "300", marginBottom: 8 },
  h2: { color: COLORS.gold, fontSize: 14, fontWeight: "600", marginTop: 20, marginBottom: 8 },
  p: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20 },
});
