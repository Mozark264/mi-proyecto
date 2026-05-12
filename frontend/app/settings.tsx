import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert } from "react-native";
import { useRouter } from "expo-router";
import { COLORS } from "../src/api";
import { useAuth } from "../src/auth";
import { useT, useT as useTr } from "../src/i18n";
import { LANGUAGES } from "../src/i18n";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

export default function Settings() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useT();

  const items = [
    { icon: "person-circle-outline", label: t("edit_profile"), onPress: () => router.push("/edit-profile"), testID: "settings-edit-profile" },
    { icon: "language-outline", label: t("language"), onPress: () => router.push("/settings?section=lang"), testID: "settings-language" },
    { icon: "notifications-outline", label: t("notifications"), onPress: () => Alert.alert(t("notifications"), "Coming soon"), testID: "settings-notifications" },
    { icon: "document-text-outline", label: t("terms"), onPress: () => router.push("/terms"), testID: "settings-terms" },
    { icon: "lock-closed-outline", label: t("privacy"), onPress: () => router.push("/privacy"), testID: "settings-privacy" },
    { icon: "information-circle-outline", label: t("about"), onPress: () => router.push("/about"), testID: "settings-about" },
    { icon: "help-circle-outline", label: t("help_support"), onPress: () => Alert.alert(t("help_support"), "support@vella.app"), testID: "settings-help" },
  ];
  if (user?.email === "luna@demo.com" || user?.role === "creator") {
    // Show admin only for demo creators (in production, role check)
  }
  // Always allow access to admin panel for demo purposes
  items.push({ icon: "shield-checkmark-outline", label: t("admin_panel"), onPress: () => router.push("/admin"), testID: "settings-admin" });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} testID="settings-back"><Ionicons name="chevron-back" size={26} color="#fff" /></TouchableOpacity>
        <Text style={styles.headerTitle}>{t("settings")}</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <View style={styles.profileBox}>
          <View style={styles.avatar}>
            {user?.avatar_b64 ? <Image source={{ uri: user.avatar_b64 }} style={{ width: "100%", height: "100%" }} /> : <Ionicons name="person" size={32} color={COLORS.textMuted} />}
          </View>
          <View>
            <Text style={styles.name}>{user?.display_name}</Text>
            <Text style={styles.email}>{user?.email}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>{t("language")}</Text>
        <View style={styles.langGrid}>
          {LANGUAGES.map((l) => (
            <TouchableOpacity
              key={l.code}
              style={[styles.langChip, lang === l.code && styles.langChipOn]}
              onPress={() => { setLang(l.code); }}
              testID={`lang-${l.code}`}
            >
              <Text style={styles.flag}>{l.flag}</Text>
              <Text style={[styles.langName, lang === l.code && { color: COLORS.gold }]}>{l.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>{t("settings")}</Text>
        {items.map((it, i) => (
          <TouchableOpacity key={i} style={styles.row} onPress={it.onPress} testID={it.testID}>
            <Ionicons name={it.icon as any} size={22} color={COLORS.textSecondary} />
            <Text style={styles.rowLabel}>{it.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => {
            Alert.alert(t("logout"), t("logout_confirm"), [
              { text: t("cancel"), style: "cancel" },
              { text: t("exit"), style: "destructive", onPress: async () => { await logout(); router.replace("/"); } },
            ]);
          }}
          testID="settings-logout"
        >
          <Ionicons name="log-out-outline" size={20} color={COLORS.ruby} />
          <Text style={styles.logoutTxt}>{t("logout")}</Text>
        </TouchableOpacity>

        <Text style={styles.version}>Vella · v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomColor: COLORS.border, borderBottomWidth: 1 },
  headerTitle: { color: "#fff", fontSize: 18, letterSpacing: 1 },
  profileBox: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, backgroundColor: COLORS.surface, borderRadius: 16, borderColor: COLORS.border, borderWidth: 1, marginBottom: 24 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.elevated, alignItems: "center", justifyContent: "center", overflow: "hidden", borderColor: COLORS.gold, borderWidth: 1 },
  name: { color: "#fff", fontSize: 18, fontWeight: "600" },
  email: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  sectionTitle: { color: COLORS.gold, fontSize: 11, letterSpacing: 2, marginBottom: 12, marginTop: 8 },
  langGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 24 },
  langChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: COLORS.elevated, borderColor: COLORS.border, borderWidth: 1 },
  langChipOn: { borderColor: COLORS.gold, backgroundColor: "rgba(212,175,55,0.08)" },
  flag: { fontSize: 16 },
  langName: { color: "#fff", fontSize: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, backgroundColor: COLORS.surface, borderRadius: 12, marginBottom: 8, borderColor: COLORS.border, borderWidth: 1 },
  rowLabel: { flex: 1, color: "#fff", fontSize: 14 },
  logoutBtn: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, padding: 14, marginTop: 16, borderColor: COLORS.ruby, borderWidth: 1, borderRadius: 12 },
  logoutTxt: { color: COLORS.ruby, fontSize: 14, fontWeight: "600" },
  version: { color: COLORS.textMuted, textAlign: "center", marginTop: 24, fontSize: 11 },
});
