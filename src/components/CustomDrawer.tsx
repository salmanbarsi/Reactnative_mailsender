import React, { useRef, useEffect } from "react";
import { View, Text, TouchableOpacity, Animated, Dimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/Feather";
import { LinearGradient } from 'expo-linear-gradient';

const screenWidth = Dimensions.get("window").width;

export default function CustomDrawer({ navigation, visible, onClose, activetab }: any) {
  const slideAnim = useRef(new Animated.Value(-screenWidth)).current;

  const menuItems = [
    { name: "Dashboad", screen: "Home", icon: "home", color: "#6366F1" },
    { name: "Send Email", screen: "Email", icon: "mail", color: "#3B82F6" },
    { name: "Send History", screen: "Send", icon: "send", color: "#10B981" },
    { name: "Recived History", screen: "Recive", icon: "inbox", color: "#F59E0B" },
    { name: "Import Emails", screen: "FileImport", icon: "folder", color: "#EC4899" },
  ];

  useEffect(() => {
    Animated.timing(slideAnim, { toValue: visible ? 0 : -screenWidth, duration: 300, useNativeDriver: false,}).start();
  }, [visible]);

  const handleNavigate = (screen: string) => {
    if (screen === activetab) {
      onClose();
      return;
    }
    navigation.navigate(screen);
    onClose();
  };

  return (
    <>
      {/* Overlay */}
      {visible && (
        <TouchableOpacity onPress={onClose} activeOpacity={1} className="absolute inset-0 bg-black/60 z-40" />
      )}

      {/* Drawer */}
      <Animated.View style={{ transform: [{ translateX: slideAnim }] }} className="absolute top-0 left-0 h-[103vh] w-[85%] z-50">
        <LinearGradient colors={["#1E293B", "#0F172A"]} className="flex-1 rounded-r-3xl" >
          <SafeAreaView className="flex-1 px-6">
            {/* Header */}
            <View className="py-8 flex-row justify-between items-center">
              <View>
                <Text className="text-white text-3xl font-bold">Menu</Text>
                <Text className="text-gray-400 text-sm mt-1">Navigate workspace</Text>
              </View>
              <TouchableOpacity onPress={onClose} className="w-11 h-11 bg-white/10 rounded-xl items-center justify-center active:bg-white/20">
                <Icon name="x" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Menu Items */}
            <View className="flex-1">
              {menuItems.map((item) => {
                const isActive = activetab === item.screen;
                return (
                  <TouchableOpacity key={item.screen} onPress={() => handleNavigate(item.screen)} activeOpacity={0.7} className="mb-3 overflow-hidden rounded-2xl">
                    {isActive ? (
                      <LinearGradient colors={[item.color, `${item.color}CC`]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} className="flex-row items-center p-4 rounded-xl" >
                        <View className="w-10 h-10 bg-white/20 rounded-lg items-center justify-center mr-3">
                          <Icon name={item.icon} size={20} color="#fff" />
                        </View>
                        <Text className="text-white text-base font-bold flex-1">
                          {item.name}
                        </Text>
                        <Icon name="check" size={18} color="#fff" />
                      </LinearGradient>
                    ) : (
                      <View className="flex-row items-center p-4 bg-white/5 rounded-xl">
                        <View className="w-10 h-10 rounded-lg items-center justify-center mr-3" style={{ backgroundColor: `${item.color}30` }}>
                          <Icon name={item.icon} size={20} color={item.color} />
                        </View>
                        <Text className="text-gray-300 text-base font-semibold flex-1">
                          {item.name}
                        </Text>
                        <Icon name="chevron-right" size={18} color="#6B7280" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Logout */}
            <View className="pb-6 pt-4 border-t border-white/10">
              <TouchableOpacity onPress={() => { console.log("Logout pressed"); onClose();}} activeOpacity={0.8}>
                <View className="flex-row justify-center items-center bg-red-500 p-4 rounded-xl">
                  <View className="w-10 h-10 bg-white/20 items-center justify-center mr-3 overflow-hidden rounded-2xl">
                    <Icon name="log-out" size={20} color="#fff" />
                  </View>
                  <Text className="text-white text-base font-bold">Logout</Text>
                </View>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </LinearGradient>
      </Animated.View>
    </>
  );
}