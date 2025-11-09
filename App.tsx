import "./global.css";
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import Home from "./src/screen/Home";
import Email from "./src/screen/Email";
import Send from "./src/screen/Send";
import Recive from "./src/screen/Recive";
import FileImport from "./src/screen/FileImport";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        <Stack.Screen name="Home" component={Home} options={{ headerShown: false }} />
        <Stack.Screen name="Email" component={Email} options={{ headerShown: false }} />
        <Stack.Screen name="Send" component={Send} options={{ headerShown: false }} />
        <Stack.Screen name="Recive" component={Recive} options={{ headerShown: false }} />
        <Stack.Screen name="FileImport" component={FileImport} options={{ headerShown: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
