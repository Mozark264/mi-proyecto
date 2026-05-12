import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator, Image } from "react-native";
import { useRouter } from "expo-router";
import { api, COLORS } from "../../src/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

type Thread = {
  other_id: string;
  other_name: string;
  other_avatar?: string;
  last_message: string;
  last_at: string;
};

export default function ChatList() {
  const router = useRouter();
  const [items, setItems] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.get("/chat/threads");
      setItems(r.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Mensajes</Text>
      </View>
      {loading ? (
        <ActivityIndicator color={COLORS.ruby} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.other_id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.ruby} />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.row}
              onPress={() => router.push(`/chat/${item.other_id}`)}
              testID={`thread-${item.other_id}`}
            >
              <View style={styles.avatar}>
                {item.other_avatar ? <Image source={{ uri: item.other_avatar }} style={{ width: "100%", height: "100%" }} /> : <Ionicons name="person" size={24} color={COLORS.textMuted} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.other_name}</Text>
                <Text style={styles.preview} numberOfLines={1}>{item.last_message}</Text>
              </View>
              <Text style={styles.time}>{new Date(item.last_at).toLocaleDateString("es", { day: "2-digit", month: "short" })}</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="chatbubbles-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No tienes conversaciones</Text>
              <Text style={styles.emptyHint}>Suscríbete a un creador para empezar a chatear</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { padding: 20 },
  title: { color: "#fff", fontSize: 32, fontWeight: "300", letterSpacing: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderBottomColor: COLORS.border, borderBottomWidth: 1 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: COLORS.elevated, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  name: { color: "#fff", fontSize: 16, fontWeight: "600" },
  preview: { color: COLORS.textSecondary, fontSize: 13, marginTop: 2 },
  time: { color: COLORS.textMuted, fontSize: 11 },
  emptyBox: { alignItems: "center", marginTop: 60, gap: 8, paddingHorizontal: 32 },
  emptyText: { color: COLORS.textPrimary, fontSize: 16 },
  emptyHint: { color: COLORS.textMuted, fontSize: 12, textAlign: "center" },
});
