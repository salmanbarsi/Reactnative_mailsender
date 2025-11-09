import React, { useState, useRef, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, Animated, Alert, ScrollView, KeyboardAvoidingView, Platform, Dimensions, StatusBar, Easing,} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import axios from "axios";
import { useNavigation } from "@react-navigation/native";
import CustomDrawer from "../components/CustomDrawer";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import NetInfo from "@react-native-community/netinfo";


export default function Email() {
  const navigation = useNavigation<any>();

  // Form state
  const [formData, setFormData] = useState<any>({ name: "", email: "", subject: "", message: "",});
  const [file, setFile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(true);

  // Drawer animation
  const [drawerOpen, setDrawerOpen] = useState(false);
  const slideAnim = useRef(new Animated.Value(-300)).current;
  const formSlideAnim = useRef(new Animated.Value(50)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const statusBannerAnim = useRef(new Animated.Value(-100)).current;
  const connectionPulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(slideAnim, { toValue: drawerOpen ? 0 : -300, duration: 300, useNativeDriver: false,}).start();
  }, [drawerOpen]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(formSlideAnim, { toValue: 0, duration: 600, useNativeDriver: true,}),
      Animated.timing(opacityAnim, { toValue: 1, duration: 600, useNativeDriver: true,}),
    ]).start();
  }, []);

useEffect(() => {
  let firstRun = true;

  const unsubscribe = NetInfo.addEventListener(state => {
    const connected = state.isConnected ?? false;

    if (!firstRun && connected !== isConnected) {
      setIsConnected(connected);
      showStatusBanner(connected ? "Connected to server" : "Working in offline mode", connected ? "success" : "warning");
    }

    if (firstRun) {
      firstRun = false; 
      setIsConnected(connected);
    }
  });

  return () => unsubscribe();
}, [isConnected]);



    const showStatusBanner = (message: string, type: "success" | "warning" | "error") => {
      Animated.sequence([ Animated.timing(statusBannerAnim, { toValue: 0, duration: 1000, easing: Easing.out(Easing.cubic), useNativeDriver: true,}), Animated.delay(3000), Animated.timing(statusBannerAnim, { toValue: -100, duration: 1000, easing: Easing.in(Easing.cubic), useNativeDriver: true,}),]).start();
    };

  const handleChange = (key: string, value: string) => {
    setFormData({ ...formData, [key]: value });
  };

  const handleFilePick = async () => {
    try {
      const res: any = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true,});
      console.log("Attachment",res.assets[0])
      if (res.canceled === false) {
        setFile(res.assets[0]);
        Alert.alert("📎 Attachment Added", `File: ${res.assets[0].name}`);
      }
    } catch (error) {
      Alert.alert("❌ Error", "Failed to pick file");
    }
  };

  const removeFile = () => setFile(null);

  const handleSubmit = async () => {
    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      Alert.alert("⚠️ Missing Fields", "Please fill all fields before sending.");
      return;
    }

    if (!formData.email.includes("@")) {
      Alert.alert("📧 Invalid Email", "Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const data = new FormData();
      data.append("name", formData.name);
      data.append("email", formData.email);
      data.append("subject", formData.subject);
      data.append("message", formData.message);
      if (file) {
        data.append("attachment", { uri: file.uri, name: file.name, type: file.mimeType || "application/octet-stream",} as any);
      }

      await axios.post("https://emailsender-android.onrender.com/api/send-emails", data, { headers: { "Content-Type": "multipart/form-data" },});

      Alert.alert("🎉 Success!", "Your email has been sent successfully!");
      setFormData({ name: "", email: "", subject: "", message: "" });
      setFile(null);
    } catch (error) {
      console.log("Send error:", error);
      Alert.alert("❌ Sending Failed", "Could not send email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const clearForm = () => {
    Alert.alert("Clear Form","Are you sure you want to clear all fields?",
      [{ text: "Cancel", style: "cancel" },
        {
            text: "Clear", style: "destructive", onPress: () => { setFormData({ name: "", email: "", subject: "", message: "" }); setFile(null);},
        },
      ]);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1 bg-[#111827]">
    <SafeAreaView />
    <StatusBar barStyle={'light-content'} backgroundColor={'black'} />

    {/* Status Banner */}
    <Animated.View style={{ transform: [{ translateY: statusBannerAnim }] }} className={`absolute top-9 left-0 right-0 z-50 px-4 py-3 flex-row justify-center ${isConnected ? 'bg-green-600' : 'bg-orange-600'}`}>
      <Animated.View style={{ transform: [{ scale: connectionPulseAnim }] }} className="mr-2">
        <Ionicons name={isConnected ? "wifi" : "cloud-offline"} size={20} color="white" />
      </Animated.View>
      <Text className="text-white font-semibold text-sm">{isConnected ? "Back to Online..." : "Offline • No Internet connection"}</Text>
    </Animated.View>


      {/* Header */}
      <Animated.View style={{ transform: [{ translateY: formSlideAnim }], opacity: opacityAnim }} className="flex-row justify-between items-center px-6 py-4 bg-gray-900 border-b border-gray-700">
        <View className="flex-row items-center">
          <TouchableOpacity onPress={() => setDrawerOpen(true)} className="w-10 h-10 rounded-xl bg-gray-800 items-center justify-center">
            <Ionicons name="menu" size={24} color="white" />
          </TouchableOpacity>
          <View className="mx-4">
            <Text className="text-white text-xl font-bold">Compose</Text>
            <Text className="text-gray-400 text-sm">Create and send emails</Text>
          </View>
        </View>
        <TouchableOpacity onPress={clearForm} className="p-2 rounded-lg bg-gray-700">
          <Text className="text-gray-300 text-sm">Clear</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Drawer Overlay */}
      {drawerOpen && (
        <TouchableOpacity onPress={() => setDrawerOpen(false)} className="absolute top-0 left-0 right-0 bottom-0 bg-black/60 z-40"/>
      )}
      <CustomDrawer navigation={navigation} visible={drawerOpen} onClose={() => setDrawerOpen(false)}  activetab={"Email"} />

      {/* Form */}
      <ScrollView className="flex-1 p-5" showsVerticalScrollIndicator={false}>
        <Animated.View style={{ transform: [{ translateY: formSlideAnim }], opacity: opacityAnim }} className="bg-gray-800 rounded-3xl p-6 shadow-2xl shadow-black/50">
          <View className="mb-6">
            <Text className="text-white text-2xl font-bold mb-2">New Message</Text>
            <View className="flex-row items-center">
              <View className={`w-3 h-3 rounded-full mr-2 ${isConnected?"bg-green-500":"bg-red-500"}`} />
              <Text className={`${isConnected?"text-green-500":"text-red-500"}`}>{isConnected ? "Online - Ready to send" : "Offline - Emails will not send"}</Text>
            </View>
          </View>

          {/* Inputs */}
          {["name", "email", "subject", "message"].map((key) => (
            <View key={key} className="mb-4">
              <Text className="text-gray-300 text-sm font-medium mb-2">
                {key === "name" ? "Your Name" : key === "email" ? "Recipient Email" : key === "subject" ? "Subject" : "Message"}
              </Text>
              <TextInput className={`rounded-xl px-4 py-4 text-white border-2 ${focusedField === key ? "border-pink-500 bg-gray-750" : "border-gray-600 bg-gray-700"}`}
                placeholder={ key === "name" ? "Enter your name" : key === "email" ? "recipient@example.com" : key === "subject" ? "What's this about?" : "Write your message here..."}
                placeholderTextColor='#9CA3AF'
                value={formData[key]}
                onChangeText={(text) => handleChange(key, text)}
                multiline={key === "message"}
                numberOfLines={key === "message" ? 6 : 1}
                textAlignVertical={key === "message" ? "top" : "center"}
                onFocus={() => setFocusedField(key)}
                onBlur={() => setFocusedField(null)}
                editable={!loading && isConnected}
              />
            </View>
          ))}

          {/* Attachment */}
          <View className="mt-4">
            <Text className="text-gray-300 text-sm font-medium mb-3">Attachment</Text>
            <View className="flex-row items-center space-x-3">
              <TouchableOpacity onPress={handleFilePick} className="flex-1 flex-row items-center justify-center bg-purple-600 rounded-xl py-4">
                <Text className="text-white text-lg mr-2">📎</Text>
                <Text className="text-white font-semibold">Choose File</Text>
              </TouchableOpacity>
              {file && (
                <TouchableOpacity onPress={removeFile} className="p-3 bg-red-500 rounded-xl">
                  <Text className="text-white text-lg">🗑️</Text>
                </TouchableOpacity>
              )}
            </View>
            {file && (
              <View className="mt-3 p-3 bg-green-500/20 rounded-lg border border-green-500/30">
                <Text className="text-green-400 text-sm">
                  📂 {file.name} ({Math.round(file.size / 1024)} KB)
                </Text>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View className="flex-row space-x-3 mt-6">
            <TouchableOpacity onPress={clearForm} disabled={loading} className="flex-1 bg-gray-700 rounded-xl py-4">
              <Text className="text-gray-300 text-center font-semibold">Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSubmit} disabled={loading || !isConnected} className={`flex-1 rounded-xl py-4 ${isConnected ? 'bg-pink-600' : 'bg-gray-600'}`}>
              <Text className="text-white text-center font-semibold">{loading ? "⏳ Sending..." : isConnected ? "🚀 Send Email" : "⚠️ Offline"}</Text>
            </TouchableOpacity>
          </View>

        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
