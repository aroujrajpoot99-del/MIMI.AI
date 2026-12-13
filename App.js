import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Alert, FlatList, Image, KeyboardAvoidingView,
  Platform, SafeAreaView, StatusBar, StyleSheet, Text, TextInput,
  TouchableOpacity, View, Switch
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import * as Speech from "expo-speech";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";
const STORAGE_KEY = "mimi_ai_chats_v1";

const starter = {
  id: "welcome",
  role: "assistant",
  text: "Assalam-o-alaikum! Main MIMI AI hoon. Aaj main aapki kis tarah madad kar sakti hoon?",
  time: Date.now()
};

export default function App() {
  const [messages, setMessages] = useState([starter]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState(null);
  const [speaking, setSpeaking] = useState(true);
  const [dark, setDark] = useState(true);
  const listRef = useRef(null);

  const colors = dark
    ? { bg: "#090914", panel: "#151528", card: "#1D1D35", text: "#F7F5FF", muted: "#A5A2BD", accent: "#9B7BFF", line: "#2C2A45" }
    : { bg: "#F5F3FC", panel: "#FFFFFF", card: "#ECE8FA", text: "#171329", muted: "#68627E", accent: "#7652DB", line: "#DDD7EF" };

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(raw => {
      if (raw) {
        const saved = JSON.parse(raw);
        if (Array.isArray(saved) && saved.length) setMessages(saved);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(messages)).catch(() => {});
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages]);

  const addMessage = (role, text, extra = {}) => {
    const item = { id: `${Date.now()}-${Math.random()}`, role, text, time: Date.now(), ...extra };
    setMessages(prev => [...prev, item]);
    return item;
  };

  const chooseImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Image select karne ke liye gallery permission allow karein.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"], allowsEditing: true, quality: 0.75, base64: true
    });
    if (!result.canceled && result.assets?.[0]) setImage(result.assets[0]);
  };

  const send = async () => {
    const prompt = input.trim();
    if ((!prompt && !image) || busy) return;
    const selectedImage = image;
    setInput("");
    setImage(null);
    addMessage("user", prompt || "Is image ko dekho.", selectedImage ? { imageUri: selectedImage.uri } : {});
    setBusy(true);
    try {
      const body = {
        message: prompt || "Please describe this image.",
        history: messages.slice(-12).map(m => ({ role: m.role, text: m.text })),
        image: selectedImage?.base64 ? {
          mimeType: selectedImage.mimeType || "image/jpeg",
          data: selectedImage.base64
        } : undefined
      };
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Server se jawab nahi mila.");
      addMessage("assistant", data.reply || "Mujhe jawab nahi mila.");
      if (speaking && data.reply) Speech.speak(data.reply, { language: "ur-PK", rate: 0.95 });
    } catch (error) {
      addMessage("assistant", `Connection error: ${error.message}\n\nBackend URL aur internet connection check karein.`);
    } finally {
      setBusy(false);
    }
  };

  const newChat = () => {
    Alert.alert("New chat", "Kya aap current chat clear karna chahte hain?", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: () => {
        Speech.stop();
        setMessages([{ ...starter, id: `welcome-${Date.now()}`, time: Date.now() }]);
      }}
    ]);
  };

  const renderMessage = ({ item }) => {
    const user = item.role === "user";
    return (
      <View style={[styles.messageRow, user && styles.userRow]}>
        <View style={[styles.bubble, { backgroundColor: user ? colors.accent : colors.card, borderColor: colors.line }]}>
          {!!item.imageUri && <Image source={{ uri: item.imageUri }} style={styles.preview} />}
          <Text style={[styles.messageText, { color: user ? "#FFFFFF" : colors.text }]}>{item.text}</Text>
          {!user && <TouchableOpacity onPress={() => Speech.speak(item.text, { language: "ur-PK" })} style={styles.speakBtn}>
            <Text style={{ color: colors.muted, fontSize: 12 }}>▶ Read aloud</Text>
          </TouchableOpacity>}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[styles.header, { backgroundColor: colors.panel, borderBottomColor: colors.line }]}>
          <View style={styles.logo}><Text style={styles.logoText}>M</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>MIMI AI</Text>
            <Text style={[styles.subtitle, { color: colors.muted }]}>Your smart AI companion</Text>
          </View>
          <TouchableOpacity onPress={newChat} style={styles.headerButton}><Text style={{ color: colors.text }}>＋ New</Text></TouchableOpacity>
        </View>

        <View style={[styles.tools, { backgroundColor: colors.panel, borderBottomColor: colors.line }]}>
          <Text style={[styles.toolLabel, { color: colors.muted }]}>Voice replies</Text>
          <Switch value={speaking} onValueChange={setSpeaking} trackColor={{ true: colors.accent }} />
          <View style={{ flex: 1 }} />
          <Text style={[styles.toolLabel, { color: colors.muted }]}>Light mode</Text>
          <Switch value={!dark} onValueChange={v => setDark(!v)} trackColor={{ true: colors.accent }} />
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.chat}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        />

        {busy && <View style={styles.loading}><ActivityIndicator color={colors.accent} /><Text style={{ color: colors.muted, marginLeft: 8 }}>MIMI soch rahi hai...</Text></View>}

        {image && <View style={[styles.imageChip, { backgroundColor: colors.card }]}>
          <Image source={{ uri: image.uri }} style={styles.chipImage} />
          <Text style={{ color: colors.text, flex: 1 }}>Image attached</Text>
          <TouchableOpacity onPress={() => setImage(null)}><Text style={{ color: "#FF7B91" }}>Remove</Text></TouchableOpacity>
        </View>}

        <View style={[styles.composer, { backgroundColor: colors.panel, borderTopColor: colors.line }]}>
          <TouchableOpacity onPress={chooseImage} style={[styles.attach, { backgroundColor: colors.card }]}><Text style={{ color: colors.text, fontSize: 21 }}>＋</Text></TouchableOpacity>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="MIMI se kuch bhi poochhein..."
            placeholderTextColor={colors.muted}
            multiline
            style={[styles.input, { color: colors.text, backgroundColor: colors.card }]}
          />
          <TouchableOpacity onPress={send} disabled={busy || (!input.trim() && !image)} style={[styles.send, { backgroundColor: colors.accent, opacity: busy || (!input.trim() && !image) ? 0.5 : 1 }]}>
            <Text style={{ color: "#FFFFFF", fontWeight: "800" }}>➤</Text>
          </TouchableOpacity>
        </View>
        <Text style={[styles.disclaimer, { color: colors.muted }]}>MIMI AI can make mistakes. Important information verify karein.</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1 },
  logo: { width: 42, height: 42, borderRadius: 15, backgroundColor: "#9B7BFF", alignItems: "center", justifyContent: "center", marginRight: 11 },
  logoText: { color: "#FFFFFF", fontSize: 25, fontWeight: "900" },
  title: { fontSize: 19, fontWeight: "900", letterSpacing: 1.2 },
  subtitle: { fontSize: 11, marginTop: 2 },
  headerButton: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, backgroundColor: "#34304F" },
  tools: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 5, borderBottomWidth: 1 },
  toolLabel: { fontSize: 11 },
  chat: { padding: 14, paddingBottom: 20 },
  messageRow: { flexDirection: "row", justifyContent: "flex-start", marginVertical: 6 },
  userRow: { justifyContent: "flex-end" },
  bubble: { maxWidth: "88%", borderRadius: 18, padding: 12, borderWidth: 1 },
  messageText: { fontSize: 15, lineHeight: 22 },
  speakBtn: { marginTop: 8, alignSelf: "flex-start" },
  preview: { width: 190, height: 150, borderRadius: 12, marginBottom: 8 },
  loading: { flexDirection: "row", alignItems: "center", paddingHorizontal: 18, paddingVertical: 8 },
  imageChip: { flexDirection: "row", alignItems: "center", marginHorizontal: 12, marginBottom: 5, padding: 8, borderRadius: 12, gap: 10 },
  chipImage: { width: 35, height: 35, borderRadius: 8 },
  composer: { flexDirection: "row", alignItems: "flex-end", padding: 10, borderTopWidth: 1, gap: 8 },
  attach: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  input: { flex: 1, maxHeight: 110, minHeight: 42, borderRadius: 15, paddingHorizontal: 13, paddingTop: 11, paddingBottom: 10, fontSize: 14 },
  send: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  disclaimer: { textAlign: "center", fontSize: 10, paddingBottom: 5 }
});
