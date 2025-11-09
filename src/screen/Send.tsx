import React, { useEffect, useRef, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, StatusBar, Animated, ActivityIndicator, Modal, TextInput, Dimensions, ScrollView, Alert, Easing} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons, MaterialIcons, FontAwesome5 } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import CustomDrawer from "../components/CustomDrawer";
import NetInfo from "@react-native-community/netinfo";
import { collection, query, orderBy, getDocs, getDocsFromCache, limit } from "firebase/firestore";
import { db } from "../../firebase";

const { height, width } = Dimensions.get("window");

const Send = () => {
  const navigation = useNavigation<any>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [emails, setEmails] = useState<any[]>([]);
  const [filteredEmails, setFilteredEmails] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [selectedEmail, setSelectedEmail] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const [activeTab, setActiveTab] = useState("All");
  const [lastSync, setLastSync] = useState<Date | null>(null);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const headerScaleAnim = useRef(new Animated.Value(1)).current;
  const searchScaleAnim = useRef(new Animated.Value(1)).current;
  const statusBannerAnim = useRef(new Animated.Value(-100)).current;
  const connectionPulseAnim = useRef(new Animated.Value(1)).current;
  const refreshSpinAnim = useRef(new Animated.Value(0)).current;
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;
  const emailCardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let firstRun = true;

    const unsubscribeNetInfo = NetInfo.addEventListener(state => {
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

    fetchEmails();
    startEntranceAnimations();

    return () => unsubscribeNetInfo();
  }, [isConnected]);


  // Tab indicator animation
  useEffect(() => {
    const tabIndex = ["All", "My mails"].indexOf(activeTab);
    Animated.spring(tabIndicatorAnim, { toValue: tabIndex, damping: 15, mass: 1, stiffness: 200, useNativeDriver: true,}).start();
  }, [activeTab]);

    const showStatusBanner = (message: string, type: "success" | "warning" | "error") => {
      Animated.sequence([ Animated.timing(statusBannerAnim, { toValue: 0, duration: 1000, easing: Easing.out(Easing.cubic), useNativeDriver: true,}), Animated.delay(3000), Animated.timing(statusBannerAnim, { toValue: -100, duration: 1000, easing: Easing.in(Easing.cubic), useNativeDriver: true,}),]).start();
    };

  const startEntranceAnimations = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true,}),
      Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 8, useNativeDriver: true,}),
      Animated.stagger(100, [ Animated.spring(headerScaleAnim, { toValue: 1, tension: 60, friction: 7, useNativeDriver: true,}), Animated.spring(searchScaleAnim, { toValue: 1, tension: 60, friction: 7, useNativeDriver: true,}),]),
    ]).start();
  };

  const fetchEmails = async () => {
    setLoading(true);
    try {
      const q = query( collection(db, "sent_emails"), orderBy("sent_at", "desc"));
      
      let snapshot;

      if (isConnected) {
        console.log("📡 Fetching from server (online mode)");
        try {
          snapshot = await getDocs(q);
          setLastSync(new Date());
          console.log(`✅ Loaded ${snapshot.docs.length} emails from server`);
        } catch (onlineError) {
          console.warn("⚠️ Online fetch failed, trying cache:", onlineError);
          snapshot = await getDocsFromCache(q);
          console.log(`💾 Loaded ${snapshot.docs.length} emails from cache (fallback)`);
        }
      } else {
        console.log("💾 Loading from cache (offline mode)");
        snapshot = await getDocsFromCache(q);
        console.log(`✅ Loaded ${snapshot.docs.length} emails from cache`);
      }

      const data = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }));
      
      setEmails(data);
      setFilteredEmails(data);
      
      // Animate email cards entrance
      Animated.timing(emailCardAnim, {  toValue: 1,  duration: 500,  useNativeDriver: true,}).start();
    } catch (error) {
      console.error("❌ Error fetching emails:", error);
      if (emails.length === 0) {
        setEmails([]);
        setFilteredEmails([]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    
    // Refresh anim
    Animated.loop(Animated.timing(refreshSpinAnim, { toValue: 1, duration: 1000, useNativeDriver: true,})).start();
    
    fetchEmails().then(() => {
      refreshSpinAnim.setValue(0);
    });
  };

  const refreshSpin = refreshSpinAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'],});

  useEffect(() => {
    let filtered = emails;

    if (activeTab === "My mails") {
      filtered = filtered.filter(
        e => e.From === "salmanbarsi8270@gmail.com" || e.from === "salmanbarsi8270@gmail.com"
      );
    }

    if (search.trim().length > 0) {
      filtered = filtered.filter(
        e =>
          e.email?.toLowerCase().includes(search.toLowerCase()) ||
          e.subject?.toLowerCase().includes(search.toLowerCase()) ||
          e.name?.toLowerCase().includes(search.toLowerCase()) ||
          e.From?.toLowerCase().includes(search.toLowerCase()) ||
          e.to?.toLowerCase().includes(search.toLowerCase())
      );
    }

    setFilteredEmails(filtered)
  }, [search, emails, activeTab]);

  const formatDate = (timestamp: any) => {
    if (!timestamp) return "Unknown date";
    const d = timestamp?.seconds ? new Date(timestamp.seconds * 1000) : new Date(timestamp);
    return d.toLocaleString("en-IN", {  day: "2-digit",  month: "short",  year: "numeric",  hour: "2-digit",  minute: "2-digit",});
  };

  const formatRelativeTime = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return formatDate(date);
  };

  const openModal = (email: any) => {
    setSelectedEmail(email);
    setModalVisible(true);
  };

  const getInitial = (text: string) => text?.charAt(0)?.toUpperCase() || "?";
  
  const getEmailColor = (email: string) => {
    const colors = ["bg-indigo-600", "bg-pink-600", "bg-purple-600", "bg-blue-600", "bg-green-600", "bg-yellow-600", "bg-red-600", "bg-teal-600"];
    const index = email?.length % colors.length || 0;
    return colors[index];
  };

  const renderItem = ({ item, index }: any) => {
    const translateY = emailCardAnim.interpolate({ inputRange: [0, 1], outputRange: [50 * (index + 1), 0],});
    
    const opacity = emailCardAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1],});

    return (
      <Animated.View style={{ transform: [{ translateY }], opacity }}>
        <TouchableOpacity onPress={() => openModal(item)} className="mx-4 my-2 bg-gray-800 rounded-2xl p-4 active:bg-gray-700" activeOpacity={0.7}>
          <View className="flex-row items-start">
            <View className={`w-12 h-12 rounded-full ${getEmailColor(item.from)} items-center justify-center mr-3`}>
              <Text className="text-white font-bold text-lg">{getInitial(item.From || item.from || "U")}</Text>
            </View>
            <View className="flex-1">
              <View className="flex-row justify-between items-start mb-1">
                <Text className="text-white font-bold text-base flex-1 mr-2" numberOfLines={1}>{item.From || item.from}</Text>
                <View className="flex-row items-center">
                  {item.important && <Ionicons name="star" size={14} color="#F59E0B" />}
                  <Text className="text-gray-400 text-xs">{formatDate(item.sent_at)}</Text>
                </View>
              </View>
              <View className="flex-row items-center mb-1"><Ionicons name="arrow-forward" size={12} color="#9CA3AF" /><Text className="text-gray-300 text-sm ml-1 flex-1" numberOfLines={1}>{item.to || "Unknown"}</Text></View>
              <Text className="text-white font-semibold text-sm mb-1" numberOfLines={1}>{item.subject || "No Subject"}</Text>
              <Text className="text-gray-400 text-xs mb-2" numberOfLines={2}>{item.message || "No message"}</Text>
              <View className="flex-row justify-between items-center">
                <View className="flex-row items-center">
                  {item.attachments > 0 && <View className="flex-row items-center mr-3"><Ionicons name="attach" size={12} color="#9CA3AF" /><Text className="text-gray-400 text-xs ml-1">{item.attachments}</Text></View>}
                  {item.read && <Ionicons name="checkmark-done" size={14} color="#10B981" />}
                </View>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const tabIndicatorPosition = tabIndicatorAnim.interpolate({ inputRange: [0, 1], outputRange: [0, width / 2 - 16] });

  return (
    <SafeAreaView className="flex-1 bg-[#0F172A]">
      <StatusBar barStyle="light-content" backgroundColor={isConnected ? "#0F172A" : "#7C2D12"} animated />
      <Animated.View style={{ transform: [{ translateY: statusBannerAnim }] }} className={`absolute top-9 left-0 right-0 z-50 px-4 py-3 flex-row justify-center ${isConnected ? 'bg-green-600' : 'bg-orange-600'}`}>
        <Animated.View style={{ transform: [{ scale: connectionPulseAnim }] }} className="mr-2">
          <Ionicons name={isConnected ? "wifi" : "cloud-offline"} size={20} color="white" />
        </Animated.View>
          <Text className="text-white font-semibold text-sm">{isConnected ? "Back to Online • Syncing..." : "Offline • No Internet connection"}</Text>
      </Animated.View>

      <Animated.View style={{ transform: [{ scale: headerScaleAnim }] }} className="bg-gradient-to-b from-gray-900 to-gray-800 px-6 py-5 border-b border-gray-700">
        <View className="flex-row justify-between items-center mb-3">
          <TouchableOpacity onPress={() => setDrawerOpen(true)} className="w-12 h-12 rounded-2xl bg-gray-800 items-center justify-center"><Ionicons name="menu" size={24} color="white" /></TouchableOpacity>
          <View className="flex-1 mx-4 items-center">
            <View className="flex-row items-center"><Text className="text-white text-2xl font-bold mr-2">Sent Emails</Text>
            <Animated.View style={{ transform: [{ scale: connectionPulseAnim }] }} className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} /></View>
            <Text className="text-gray-400 text-sm">{emails.length} {emails.length === 1 ? "message" : "messages"} • <Text className={`${isConnected ? 'text-green-400' : 'text-red-400'}`}>{isConnected ? 'Online' : 'Offline'}</Text>{lastSync && isConnected ? ` • Synced ${formatRelativeTime(lastSync)}` : ""}</Text>
          </View>
          <TouchableOpacity onPress={onRefresh} className="w-12 h-12 rounded-2xl bg-gray-800 items-center justify-center" disabled={refreshing}>
            <Animated.View style={{ transform: [{ rotate: refreshSpin }] }}><Ionicons name="refresh" size={22} color={refreshing ? "#6366F1" : "#9CA3AF"} /></Animated.View>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <Animated.View style={{ transform: [{ scale: searchScaleAnim }] }} className="px-4 py-3">
        <View className="bg-gray-900 border-2 border-gray-700 flex-row items-center rounded-2xl px-4 py-3">
          <Ionicons name="search" size={20} color="#6366F1" />
          <TextInput placeholder="Search..." placeholderTextColor="#6B7280" className="flex-1 text-white px-3" value={search} onChangeText={setSearch} selectionColor="#6366F1" />
          {search.length > 0 && <TouchableOpacity onPress={() => setSearch("")}><Ionicons name="close-circle" size={20} color="#6B7280" /></TouchableOpacity>}
        </View>
      </Animated.View>

      <View className="px-4 py-3">
        <View className="bg-gray-800 rounded-2xl p-1 flex-row relative">
          <Animated.View style={{ transform: [{ translateX: tabIndicatorPosition }] }} className="absolute w-1/2 h-full bg-indigo-600 rounded-xl mt-1" />
          {[{ label: "All", count: emails.length }, { label: "My mails", count: emails.filter(e => e.From === "salmanbarsi8270@gmail.com" || e.from === "salmanbarsi8270@gmail.com").length }].map(({ label, count }) => (
            <TouchableOpacity key={label} onPress={() => setActiveTab(label)} className="flex-1 py-3 rounded-xl flex-row items-center justify-center z-10">
              <Text className={`ml-2 text-sm font-bold ${activeTab === label ? "text-white" : "text-gray-300"}`}>{label}</Text>
              <View className={`ml-2 px-2 py-1 rounded-full ${activeTab === label ? "bg-indigo-500" : "bg-gray-700"}`}>
                <Text className={`text-xs font-bold ${activeTab === label ? "text-white" : "text-gray-300"}`}>{count}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center"><ActivityIndicator size="large" color="#6366F1" /><Text className="text-gray-400 mt-4">{isConnected ? "Loading emails..." : "Loading cached emails..."}</Text></View>
      ) : (
        <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}>
          <FlatList data={filteredEmails} keyExtractor={(i, x) => i.id || `email-${x}`} renderItem={renderItem} refreshing={refreshing} onRefresh={onRefresh} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}
            ListEmptyComponent={<View className="flex-1 items-center justify-center mt-20"><FontAwesome5 name={search ? "search" : isConnected ? "envelope" : "wifi"} size={80} color="#4B5563" /><Text className="text-gray-400 text-xl font-bold mt-6">{search ? "No emails found" : isConnected ? "No emails sent" : "No cached emails"}</Text></View>} />
        </Animated.View>
      )}

      <CustomDrawer navigation={navigation} visible={drawerOpen} onClose={() => setDrawerOpen(false)} activetab="Send" />

      {/* Enhanced Modal */}
      <Modal visible={modalVisible} transparent animationType="fade" statusBarTranslucent>
        <View className="flex-1 bg-black/90 items-center justify-center px-4">
                <Animated.View style={{ maxHeight: height * 0.85, transform: [{ scale: fadeAnim }] }} className="bg-gray-900 w-full rounded-3xl p-6 border-2 border-gray-700 shadow-2xl">
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }}>
              <View className="flex-row justify-between items-center mb-6">
                <View className="flex-row items-center">
                  <View className={`w-10 h-10 rounded-full ${getEmailColor(selectedEmail?.from)} items-center justify-center mr-3`}>
                    <Text className="text-white font-bold text-lg">{getInitial(selectedEmail?.from || "U")}</Text>
                  </View>
                  <View>
                    <Text className="text-white text-xl font-bold">Email Details</Text>
                    <Text className="text-gray-400 text-xs">{selectedEmail && formatDate(selectedEmail.sent_at)}</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setModalVisible(false)} className="w-10 h-10 bg-gray-800 rounded-full items-center justify-center active:bg-gray-700" activeOpacity={0.7}>
                  <Ionicons name="close" size={22} color="white" />
                </TouchableOpacity>
              </View>
      
              {selectedEmail && (
                <View className="space-y-4">
                  {!isConnected && (
                    <View className="bg-orange-900/30 border border-orange-500/50 rounded-xl px-4 py-3 flex-row items-center mb-2">
                      <Ionicons name="information-circle" size={20} color="#F59E0B" />
                      <Text className="text-orange-300 text-sm ml-2 flex-1">Viewing offline data - may not be up to date</Text>
                    </View>
                  )}
                  {isConnected && (
                    <View className="bg-green-900/30 border border-green-500/50 rounded-xl px-4 py-3 flex-row items-center mb-2">
                      <Ionicons name="cloud-done" size={20} color="green" />
                      <Text className="text-green-300 text-sm ml-2 flex-1">Online- Viewing fetch data</Text>
                    </View>
                  )}
                  <View className="bg-gray-800 rounded-xl p-4 mb-2"><Text className="text-white text-base font-semibold">From: {selectedEmail.from || selectedEmail.From || "Unknown"}</Text></View>
                  <View className="bg-gray-800 rounded-xl p-4 mb-2"><Text className="text-white text-base font-semibold">To: {selectedEmail.to === "salmanbarsi8270@gmail.com"?"Me":selectedEmail.to}</Text></View>
                  <View className="bg-gray-800 rounded-xl p-4 mb-2"><Text className="text-white text-base font-semibold">Subject: {selectedEmail.subject || "No Subject"}</Text></View>
                  <View className="bg-gray-800 rounded-xl p-4 mb-2"><Text className="text-white text-base leading-6">{selectedEmail.message || "No message content"}</Text></View>
                  <View className="flex-row justify-between items-center mt-4">
                    <Text className="text-gray-400 text-xs">Received: {formatDate(selectedEmail.sent_at)}</Text>
                    <View className="flex-row items-center">
                       <Ionicons name={isConnected ? "cloud-done" : "cloud-offline"} size={14} color={isConnected ? "#10B981" : "#9CA3AF"} />
                      <Text className="text-gray-400 text-xs ml-1">{isConnected ? 'Online' : 'Offline'}</Text>
                    </View>
                  </View>
                </View>
              )}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default Send;