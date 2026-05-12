import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { COLORS } from "../src/api";
import { useT } from "../src/i18n";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

export default function Terms() {
  const router = useRouter();
  const { t } = useT();
  return (
    <SafeAreaView style={s.c}>
      <View style={s.h}>
        <TouchableOpacity onPress={() => router.back()} testID="terms-back"><Ionicons name="chevron-back" size={26} color="#fff" /></TouchableOpacity>
        <Text style={s.ht}>{t("terms")}</Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <Text style={s.h1}>Terms & Conditions</Text>
        <Text style={s.p}>Last updated: 2026</Text>
        <Text style={s.h2}>1. Eligibility</Text>
        <Text style={s.p}>You must be 18+ to use Vella. By registering you confirm your age and accept these terms.</Text>
        <Text style={s.h2}>2. Content</Text>
        <Text style={s.p}>Adult content between consenting adults is allowed. Illegal content (minors, non-consensual, trafficking) is strictly prohibited and will be reported to authorities.</Text>
        <Text style={s.h2}>3. Encounters</Text>
        <Text style={s.p}>Vella facilitates introductions only. All encounters are arranged between adults at their own risk and responsibility.</Text>
        <Text style={s.h2}>4. Payments</Text>
        <Text style={s.p}>Platform retains 20% of base price. Bonus surcharges (+20% new partner, +10% repeat, +15% creator-provided site) go entirely to the creator.</Text>
        <Text style={s.h2}>5. Verification</Text>
        <Text style={s.p}>All users undergo manual verification (DNI + selfie). Vella may reject or suspend accounts at its discretion.</Text>
        <Text style={s.h2}>6. Liability</Text>
        <Text style={s.p}>Vella is not responsible for in-person encounters. Users are responsible for their own safety, consent, and legal compliance in their jurisdiction.</Text>
        <Text style={s.h2}>7. Termination</Text>
        <Text style={s.p}>You may delete your account at any time. We reserve the right to terminate accounts violating these terms.</Text>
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
