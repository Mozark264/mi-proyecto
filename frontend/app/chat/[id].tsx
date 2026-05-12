import React, { useEffect, useState, useRef, useCallback } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api, COLORS } from "../../src/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/auth";

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [otherName, setOtherName] = useState("");
  const listRef = useRef<FlatList>(null);

  const load = useCallback(async () => {
    try {
      const [msgs, u] = await Promise.all([
        api.get(`/chat/with/${id}`),
        api.get(`/creators/${id}`).catch(() => null),
      ]);
      setMessages(msgs.data);
      if (u?.data) setOtherName(u.data.display_name);
    } catch {}
  }, [id]);

  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);

  const send = async () => {
    if (!text.trim()) return;
    try {
      const r = await api.post("/chat/send", { to_user_id: id, text });
      setMessages([...messages, r.data]);
      setText("");
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail || "No se pudo enviar");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} testID="chat-back-btn"><Ionicons name="chevron-back" size={26} color="#fff" /></TouchableOpacity>
        <Text style={styles.headerTitle}>{otherName || "Chat"}</Text>
        <View style={{ width: 26 }} />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }} keyboardVerticalOffset={Platform.OS === "ios" ? 60 : 0}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 8 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const mine = item.from_id === user?.id;
            return (
              <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
                <Text style={[styles.bubbleText, mine && { color: "#fff" }]}>{item.text}</Text>
              </View>
            );
          }}
          ListEmptyComponent={<Text style={{ color: COLORS.textMuted, textAlign: "center", marginTop: 40 }}>Sin mensajes</Text>}
        />
        <View style={styles.inputRow}>
          <TextInput
            value={text}
            onChangeText={setText}
            style={styles.input}
            placeholder="Escribe un mensaje..."
            placeholderTextColor={COLORS.textMuted}
            multiline
            testID="chat-input"
          />
          <TouchableOpacity onPress={send} style={styles.sendBtn} testID="chat-send-btn">
            <Ionicons name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomColor: COLORS.border, borderBottomWidth: 1 },
  headerTitle: { color: "#fff", fontSize: 18, letterSpacing: 1 },
  bubble: { maxWidth: "75%", padding: 12, borderRadius: 16 },
  bubbleMine: { backgroundColor: COLORS.ruby, alignSelf: "flex-end", borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: COLORS.elevated, alignSelf: "flex-start", borderBottomLeftRadius: 4 },
  bubbleText: { color: "#fff", fontSize: 14 },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, padding: 12, borderTopColor: COLORS.border, borderTopWidth: 1 },
  input: { flex: 1, backgroundColor: COLORS.elevated, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 12, color: "#fff", maxHeight: 100, minHeight: 44 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.ruby, alignItems: "center", justifyContent: "center" },
});
