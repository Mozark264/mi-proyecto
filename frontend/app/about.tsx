import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { COLORS } from "../src/api";
import { useT } from "../src/i18n";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

export default function About() {
  const router = useRouter();
  const { t } = useT();
  return (
    <SafeAreaView style={s.c}>
      <View style={s.h}>
        <TouchableOpacity onPress={() => router.back()} testID="about-back"><Ionicons name="chevron-back" size={26} color="#fff" /></TouchableOpacity>
        <Text style={s.ht}>{t("about")}</Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, alignItems: "center", paddingBottom: 40 }}>
        <View style={s.logo}><Ionicons name="diamond" size={48} color={COLORS.gold} /></View>
        <Text style={s.brand}>VELLA</Text>
        <Text style={s.tag}>Premium encounters for active souls</Text>
        <Text style={s.ver}>Version 1.0.0 · Build 2026.05</Text>
        <Text style={s.desc}>
          Vella is a premium platform that connects adult creators with subscribers, with a unique focus on rewarding real in-person encounters with diversity-driven bonuses and dual GPS verification.
        </Text>
        <Text style={s.feat}>✦ Multi-language: 11 languages</Text>
        <Text style={s.feat}>✦ Manual identity verification</Text>
        <Text style={s.feat}>✦ AI moderation (Claude)</Text>
        <Text style={s.feat}>✦ GPS check-in encounters</Text>
        <Text style={s.feat}>✦ Bonus diversity economy</Text>
        <Text style={s.copy}>© 2026 Vella Labs · All rights reserved</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.bg },
  h: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomColor: COLORS.border, borderBottomWidth: 1 },
  ht: { color: "#fff", fontSize: 18 },
  logo: { width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.surface, alignItems: "center", justifyContent: "center", borderColor: COLORS.gold, borderWidth: 2, marginTop: 32 },
  brand: { color: "#fff", fontSize: 36, fontWeight: "300", letterSpacing: 8, marginTop: 16 },
  tag: { color: COLORS.gold, fontSize: 12, letterSpacing: 1, marginTop: 8 },
  ver: { color: COLORS.textMuted, fontSize: 11, marginTop: 24 },
  desc: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 24 },
  feat: { color: COLORS.textPrimary, fontSize: 13, marginTop: 8 },
  copy: { color: COLORS.textMuted, fontSize: 11, marginTop: 32 },
});
