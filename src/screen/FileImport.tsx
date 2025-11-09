import React, { useEffect, useRef, useState } from "react";
import { View, Text, TouchableOpacity, Animated, Alert, ScrollView, TextInput, StatusBar, Platform, KeyboardAvoidingView, ActivityIndicator, Modal, Easing,} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as XLSX from "xlsx";
import axios from "axios";
import { SafeAreaView } from "react-native-safe-area-context";
import CustomDrawer from "../components/CustomDrawer";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import NetInfo from "@react-native-community/netinfo";

// Base64 polyfill for XLSX
import { decode as atob, encode as btoa } from "base-64";
if (typeof global.btoa === "undefined") global.btoa = btoa;
if (typeof global.atob === "undefined") global.atob = atob;

export default function FileImport() {
  const navigation = useNavigation<any>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [file, setFile] = useState<any>(null);
  const [excelData, setExcelData] = useState<any[]>([]);
  const [commonFormData, setCommonFormData] = useState({ subject: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isConnected, setIsConnected] = useState(true);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(50)).current;
  const headerSlideAnim = useRef(new Animated.Value(-100)).current;
  const cardScaleAnim = useRef(new Animated.Value(0.9)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const statusBannerAnim = useRef(new Animated.Value(-100)).current;
  const connectionPulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(headerSlideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(slideUpAnim, { toValue: 0, duration: 700, useNativeDriver: true }),
        Animated.timing(cardScaleAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  useEffect(() => {
    if (loading) {
      Animated.timing(progressAnim, { toValue: uploadProgress, duration: 500, useNativeDriver: false }).start();
    }
  }, [uploadProgress, loading]);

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

  const handleFilePick = async () => {
    try {
      const res: any = await DocumentPicker.getDocumentAsync({ type: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel", ],});
      if (res.canceled) return;
      const fileAsset = res.assets[0];
      setFile(fileAsset);
      setLoading(true);

      const fileBase64 = await FileSystem.readAsStringAsync(fileAsset.uri, { encoding: FileSystem.EncodingType.Base64 });
      const workbook = XLSX.read(fileBase64, { type: "base64" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      setExcelData(json);
      setLoading(false);

      Animated.sequence([ Animated.timing(cardScaleAnim, { toValue: 1.02, duration: 200, useNativeDriver: true }), Animated.timing(cardScaleAnim, { toValue: 1, duration: 200, useNativeDriver: true }),]).start();

      Alert.alert("✅ File Loaded", `Successfully loaded ${json.length - 1} entries`);
    } catch (error) {
      console.error(error);
      setLoading(false);
      Alert.alert("❌ Error", "Failed to read Excel file. Please make sure it's valid.");
    }
  };

  const handleInputChange = (key: string, value: string) => setCommonFormData({ ...commonFormData, [key]: value });

  const simulateProgress = () => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 20;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
      }
      setUploadProgress(progress);
    }, 300);
  };

  const handleBulkUpload = async () => {
    if (!file || excelData.length <= 1) return Alert.alert("⚠️ Missing File", "Please import a valid Excel file first.");
    if (!commonFormData.subject || !commonFormData.message) return Alert.alert("⚠️ Missing Details", "Please fill subject and message.");

    try {
      setLoading(true);
      setUploadProgress(0);
      simulateProgress();

      const data = new FormData();
      data.append("file", { uri: file.uri, name: file.name, type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" } as any);
      data.append("subject", commonFormData.subject);
      data.append("message", commonFormData.message);

      await axios.post("https://emailsender-android.onrender.com/api/import-emails", data, { headers: { "Content-Type": "multipart/form-data" } });
      setUploadProgress(100);

      setTimeout(() => {
        Alert.alert("🎉 Success", "All emails sent successfully!");
        setFile(null);
        setExcelData([]);
        setCommonFormData({ subject: "", message: "" });
        setLoading(false);
        setUploadProgress(0);
      }, 500);
    } catch (err) {
      console.error(err);
      setLoading(false);
      setUploadProgress(0);
      Alert.alert("❌ Failed", "Could not send emails. Please try again.");
    }
  };

  const clearAll = () => {
    Alert.alert("Clear Data", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: () => { setFile(null); setExcelData([]); setCommonFormData({ subject: "", message: "" }); } },
    ]);
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-[#0F172A]" behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <SafeAreaView className="flex-1">
        <StatusBar barStyle="light-content" backgroundColor="#0F172A" />

      {/* Status Banner */}
      <Animated.View style={{ transform: [{ translateY: statusBannerAnim }] }} className={`absolute top-9 left-0 right-0 z-50 px-4 py-3 flex-row justify-center ${isConnected ? 'bg-green-600' : 'bg-orange-600'}`}>
        <Animated.View style={{ transform: [{ scale: connectionPulseAnim }] }} className="mr-2">
          <Ionicons name={isConnected ? "wifi" : "cloud-offline"} size={20} color="white" />
        </Animated.View>
        <Text className="text-white font-semibold text-sm">{isConnected ? "Back to Online..." : "Offline • No Internet connection"}</Text>
      </Animated.View>

        {/* Header */}
        <Animated.View style={{ transform: [{ translateY: headerSlideAnim }], shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4.65, elevation: 8 }} className="bg-gradient-to-r from-gray-900 to-gray-800 px-6 py-5 border-b border-gray-700">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <TouchableOpacity onPress={() => setDrawerOpen(true)} className="w-12 h-12 rounded-2xl bg-gray-800 items-center justify-center mr-4">
                <Ionicons name="menu" size={24} color="white" />
              </TouchableOpacity>
              <View>
                <Text className="text-white text-2xl font-bold">Bulk Email</Text>
                <Text className="text-gray-400 text-sm">Import from Excel files</Text>
              </View>
            </View>
            <TouchableOpacity onPress={clearAll} className="w-12 h-12 rounded-2xl bg-gray-800 items-center justify-center">
              <Ionicons name="refresh" size={24} color="#9CA3AF" />
            </TouchableOpacity>
          </View>
        </Animated.View>

        <CustomDrawer navigation={navigation} visible={drawerOpen} onClose={() => setDrawerOpen(false)} activetab="FileImport" />

        {/* Body */}
        <ScrollView className="flex-1 p-5" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideUpAnim }, { scale: cardScaleAnim }] }} className="bg-gradient-to-b from-gray-900 to-gray-800 rounded-3xl p-6 border border-gray-700">

            {/* File Upload */}
            <View className="mb-6">
              <View className="flex-row items-center mb-4">
                <View className="w-10 h-10 rounded-xl bg-blue-500/20 items-center justify-center mr-3">
                  <Ionicons name="document-attach" size={20} color="#60A5FA" />
                </View>
                <View>
                  <Text className="text-white text-lg font-bold">Upload Excel File</Text>
                  <Text className="text-gray-400 text-sm">Supported: .xlsx, .xls</Text>
                </View>
              </View>

              <TouchableOpacity onPress={handleFilePick} disabled={loading} className={`bg-gradient-to-r from-blue-500 to-purple-600 border border-purple-600 rounded-2xl py-5 items-center justify-center ${loading ? 'opacity-50' : 'active:opacity-90'}`}>
                {loading ? <ActivityIndicator size="large" color="white" /> : <View className="items-center"><Ionicons name="cloud-upload" size={32} color="white" /><Text className="text-white text-lg font-bold mt-2">Choose Excel File</Text><Text className="text-white/80 text-sm mt-1">Tap to browse files</Text></View>}
              </TouchableOpacity>

              {file && (
                <View className="mt-4 bg-green-500/20 border border-green-500/40 rounded-2xl p-4">
                  <View className="flex-row justify-between">
                    <View className="flex-row"><Ionicons name="checkmark-circle" size={20} color="#34D399" /><Text className="text-green-400 ml-2 font-semibold">File Selected</Text></View>
                    <TouchableOpacity onPress={() => setPreviewVisible(true)} className="bg-gray-700 px-3 py-1 rounded-lg"><Text className="text-blue-400 text-sm">View File</Text></TouchableOpacity>
                  </View>
                  <Text className="text-green-300 text-sm mt-1">{file.name} ({Math.round(file.size / 1024)} KB)</Text>
                  <Text className="text-green-200 text-xs mt-1">{excelData.length - 1} contacts loaded</Text>
                </View>
              )}
            </View>

            {/* Email Content */}
            <View className="mb-6">
              <View className="flex-row items-center mb-4">
                <View className="w-10 h-10 rounded-xl bg-green-500/20 items-center justify-center mr-3"><Ionicons name="mail" size={20} color="#34D399" /></View>
                <Text className="text-white text-lg font-bold">Email Content</Text>
              </View>
              <View className="space-y-4">
                <TextInput placeholder="Enter email subject..." placeholderTextColor="#6B7280" value={commonFormData.subject} onChangeText={text => handleInputChange("subject", text)} className="bg-gray-800 text-white rounded-2xl px-4 py-4 border border-gray-600"/>
                <TextInput placeholder="Type your email message here..." placeholderTextColor="#6B7280" value={commonFormData.message} onChangeText={text => handleInputChange("message", text)} className="bg-gray-800 text-white rounded-2xl px-4 py-4 border border-gray-600 min-h-[120px] mt-3" multiline numberOfLines={5} textAlignVertical="top"/>
              </View>
            </View>

            {/* Action Buttons */}
            <View className="flex-row space-x-4">
              <TouchableOpacity onPress={clearAll} className="flex-1 bg-purple-800 rounded-2xl py-4 items-center justify-center active:bg-gray-600"><Text className="text-gray-300 font-semibold">Reset</Text></TouchableOpacity>
              <TouchableOpacity onPress={handleBulkUpload} disabled={loading || !file} className="flex-1 rounded-2xl py-4 items-center justify-center border border-purple-600 ml-2">{loading ? <ActivityIndicator color="white" /> : <View className="flex-row items-center"><Ionicons name="send" size={20} color="white" /><Text className="text-white font-bold text-lg ml-2">Send All</Text></View>}</TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>

        {/* Preview Modal */}
        <Modal visible={previewVisible} transparent animationType="slide">
          <View className="flex-1 bg-black/70 justify-center px-6">
            <View className="bg-gray-900 rounded-3xl p-6 max-h-96">
              <View className="flex-row justify-between items-center mb-4">
                <Text className="text-white text-xl font-bold">📋 Data Preview</Text>
                <TouchableOpacity onPress={() => setPreviewVisible(false)}><Ionicons name="close" size={24} color="white" /></TouchableOpacity>
              </View>
              <ScrollView>
                {excelData.slice(0, 10).map((row, i) => (
                  <View key={i} className={`flex-row py-3 ${i % 2 === 0 ? 'bg-gray-800' : 'bg-gray-700'} rounded-lg mb-2 px-3`}>
                    {row.map((cell: any, j: number) => <Text key={j} className="text-gray-300 text-sm flex-1 mx-1" numberOfLines={1}>{String(cell)}</Text>)}
                  </View>
                ))}
              </ScrollView>
              <Text className="text-gray-400 text-center mt-3">Showing {Math.min(10, excelData.length)} of {excelData.length} rows</Text>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
