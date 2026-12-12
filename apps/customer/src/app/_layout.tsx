import { Stack } from "expo-router/stack";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { BookingProvider } from "@/lib/booking";

export const unstable_settings = { initialRouteName: "(tabs)" };

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BookingProvider>
        {/* oxlint-disable-next-line react/style-prop-object -- expo-status-bar takes a string */}
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="book" options={{ presentation: "modal" }} />
        </Stack>
      </BookingProvider>
    </GestureHandlerRootView>
  );
}
