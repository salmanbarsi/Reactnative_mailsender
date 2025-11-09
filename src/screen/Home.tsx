import React, { useRef, useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ImageBackground, StatusBar, Animated, Dimensions, ScrollView, Easing} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import CustomDrawer from "../components/CustomDrawer";
import { Ionicons, MaterialIcons, FontAwesome5, Feather } from "@expo/vector-icons";
import { db } from "../../firebase";
import { collection, query, onSnapshot } from "firebase/firestore";
import NetInfo from "@react-native-community/netinfo";
import axios from "axios";

const { width } = Dimensions.get("window");

export default function Home({ navigation }: any) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sendmailslength, setsendmailslength] = useState<any>("calculating...")
  const [reciveemaillength, setreciveemaillength] = useState<any>("calculating...")
  const [isConnected, setIsConnected] = useState(true);
  const connectionPulseAnim = useRef(new Animated.Value(1)).current;

  // Animations
  const headerAnim = useRef(new Animated.Value(-100)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const statusBannerAnim = useRef(new Animated.Value(-100)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(headerAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
      Animated.timing(contentAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

    useEffect(() => {
      const previousConnection = { current: true };

      const unsubscribeNetInfo = NetInfo.addEventListener((state) => {
        const connected = state.isConnected ?? false;

        if (connected && !previousConnection.current) {
          showStatusBanner("Connected to server", "success");
        } else if (!connected && previousConnection.current) {
          showStatusBanner("Working in offline mode", "warning");
        }

        setIsConnected(connected);
        previousConnection.current = connected;
      });

      return () => unsubscribeNetInfo();
    }, []);


    const showStatusBanner = (message: string, type: "success" | "warning" | "error") => {
      Animated.sequence([ Animated.timing(statusBannerAnim, { toValue: 0, duration: 1000, easing: Easing.out(Easing.cubic), useNativeDriver: true,}), Animated.delay(3000), Animated.timing(statusBannerAnim, { toValue: -100, duration: 1000, easing: Easing.in(Easing.cubic), useNativeDriver: true,}),]).start();
    };

    async function fetchdata(){
      console.log("fetchdata in home...")
      await axios.get("https://emailsender-android.onrender.com/read-mails")
    }

  useEffect(() => {
    if(isConnected){
      fetchdata()
    }
    const sentQuery = query(collection(db, "sent_emails"));
    const sentUnsub = onSnapshot(sentQuery,(snapshot) => {setsendmailslength(snapshot.docs.length);},(error) => console.error("Sent emails snapshot error:", error));
    const inboxQuery = query(collection(db, "inbox"));
    const inboxUnsub = onSnapshot(inboxQuery,(snapshot) => {setreciveemaillength(snapshot.docs.length);},(error) => console.error("Inbox snapshot error:", error)
    );

    // Cleanup listeners on unmount
    return () => {sentUnsub();inboxUnsub();};
  }, []);



  const QuickActionCard = ({ icon, title, subtitle, color, onPress, delay }: any) => {
    const anim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      const timeout = setTimeout(() => {
        Animated.spring(anim, { toValue: 1, useNativeDriver: true }).start();
      }, delay);
      return () => clearTimeout(timeout);
    }, []);

    return (
      <Animated.View style={{ transform: [ { scale: anim }, { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }, ],}}>
        <TouchableOpacity onPress={onPress} className={`mx-2 mb-4 rounded-2xl p-5 ${color}`} style={{ width: (width - 60) / 2, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 5, elevation: 5 }}>
          <View className="items-center">
            <View className="w-12 h-12 rounded-xl bg-white/20 items-center justify-center mb-2">{icon}</View>
            <Text className="text-white font-bold text-center">{title}</Text>
            <Text className="text-white/80 text-xs text-center">{subtitle}</Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const StatCard = ({ value, label, icon, trend }: any) => (
    <Animated.View style={{ opacity: contentAnim, transform: [{ translateY: contentAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }} className="bg-gray-800/80 rounded-2xl p-4 mx-1 flex-1">
      <View className="flex-row items-center justify-between mb-2">
        <View className="w-10 h-10 rounded-xl bg-blue-500/20 items-center justify-center">{icon}</View>
        {trend !== undefined && (
          <View className={`px-2 py-1 rounded-lg ${trend > 0 ? "bg-green-500/20" : "bg-red-500/20"}`}>
            <Text className={`text-xs font-bold ${trend > 0 ? "text-green-400" : "text-red-400"}`}>
              {trend > 0 ? "↑" : "↓"} {Math.abs(trend)}%
            </Text>
          </View>
        )}
      </View>
      <Text className="text-white font-bold text-xl">{value}</Text>
      <Text className="text-gray-400 text-sm">{label}</Text>
    </Animated.View>
  );

  return (
    <ImageBackground source={{ uri: "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=2070&q=80" }} className="flex-1 bg-[#111827]" blurRadius={2}>
      <SafeAreaView className="flex-1 bg-black/50">
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

        <Animated.View style={{ transform: [{ translateY: statusBannerAnim }] }} className={`absolute top-9 left-0 right-0 z-50 px-4 py-3 flex-row justify-center ${isConnected ? 'bg-green-600' : 'bg-orange-600'}`}>
          <Animated.View style={{ transform: [{ scale: connectionPulseAnim }] }} className="mr-2">
              <Ionicons name={isConnected ? "wifi" : "cloud-offline"} size={20} color="white" />
          </Animated.View>
          <Text className="text-white font-semibold text-sm">{isConnected ? "Back to Online..." : "Offline • No Internet connection"}</Text>
        </Animated.View>

        {/* Header */}
        <Animated.View style={{ transform: [{ translateY: headerAnim }] }} className="px-6 py-4">
          <View className="flex-row items-center justify-between">
            <TouchableOpacity onPress={() => setDrawerOpen(true)} className="w-12 h-12 rounded-2xl bg-gray-800/80 items-center justify-center mr-4">
              <Ionicons name="menu" size={24} color="white" />
            </TouchableOpacity>
            <Text className="text-white text-2xl font-bold">Welcome Back! </Text>
            <TouchableOpacity className="w-12 h-12 rounded-2xl bg-gray-800/80 items-center justify-center">
              <Ionicons name="notifications-outline" size={24} color="white" />
            </TouchableOpacity>
          </View>
          <View className="flex-row justify-center items-center mt-2">
            <MaterialIcons name={isConnected ? "wifi" : "wifi-off"} size={20} color={isConnected ? "#4ade80" : "#f87171"} />
            <Text className={`ml-2 font-bold ${isConnected ? "text-green-400" : "text-red-400"}`}>{isConnected ? "Online" : "Offline"}</Text>
          </View>
        </Animated.View>

        {/* Content */}
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
          <Animated.View style={{ opacity: contentAnim, transform: [{ translateY: contentAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }} className="px-6 py-6 items-center">
            <Text className="text-3xl font-bold text-white mb-2">Email Dashboard</Text>
            <Text className="text-gray-300 text-center mb-2">Manage your email campaigns efficiently</Text>
          </Animated.View>

          {/* Stats */}
          <View className="px-6 mb-6 flex-col justify-between">
            <StatCard value={sendmailslength} label="Sent Emails" icon={<Feather name="send" size={20} color="#60A5FA" />} trend={12} />
            <Text></Text>
            <StatCard value={reciveemaillength} label="Recived Emails" icon={<FontAwesome5 name="inbox" size={20} color="#34D399" />} trend={5} />
          </View>

          {/* Quick Actions */}
          <View className="px-6 mb-6 flex-row flex-wrap justify-between">
            <View className="flex-row">
              <QuickActionCard icon={<MaterialIcons name="send" size={24} color="white" />} title="Send Email" subtitle="Compose message" color="bg-blue-500" onPress={() => navigation.navigate("Email")} delay={100} />
              <QuickActionCard icon={<Ionicons name="time-outline" size={24} color="white" />} title="Send Historys" subtitle="Youu sended mails" color="bg-green-500" onPress={() => navigation.navigate("Send")} delay={200} />
            </View>
            <View className="flex-row">
              <QuickActionCard icon={<FontAwesome5 name="inbox" size={20} color="white" />} title="Inbox" subtitle="Recived mails" color="bg-purple-500" onPress={() => navigation.navigate("Recive")} delay={300} />
              <QuickActionCard icon={<Ionicons name="file-tray-full-outline" size={24} color="white" />} title="ImportEmails" subtitle="Bulk send from Excel file" color="bg-orange-500" onPress={() => navigation.navigate("FileImport")} delay={400} />
            </View>
          </View>
        </ScrollView>

        {/* Drawer */}
        <CustomDrawer navigation={navigation} visible={drawerOpen} onClose={() => setDrawerOpen(false)} activetab="Home" />
      </SafeAreaView>
    </ImageBackground>
  );
}
