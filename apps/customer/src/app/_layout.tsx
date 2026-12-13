import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, ThemeProvider } from "expo-router";
import { Stack } from "expo-router/stack";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { BookingProvider } from "@/lib/booking";
import { colors } from "@/theme";

export const unstable_settings = { initialRouteName: "(tabs)" };

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

/** Navigation chrome in the app's navy, so headers and sheets match. */
const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    border: colors.line,
    card: colors.background,
    primary: colors.lime,
    text: colors.text,
  },
};

const pushedScreen = {
  headerBackButtonDisplayMode: "minimal",
  headerLargeTitleEnabled: false,
  headerShadowVisible: false,
  headerShown: true,
  headerStyle: { backgroundColor: colors.background },
  headerTintColor: colors.text,
} as const;

export default function RootLayout() {
  return (
    <GestureHandlerRootView
      style={{ backgroundColor: colors.background, flex: 1 }}
    >
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={navigationTheme}>
          <BookingProvider>
            {/* oxlint-disable-next-line react/style-prop-object -- expo-status-bar takes a string */}
            <StatusBar style="light" />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="book" options={{ presentation: "modal" }} />
              <Stack.Screen
                name="sign-in"
                options={{
                  contentStyle: { backgroundColor: colors.background },
                  presentation: "formSheet",
                  sheetAllowedDetents: [0.62, 1],
                  sheetCornerRadius: 28,
                  sheetGrabberVisible: true,
                }}
              />
              <Stack.Screen
                name="visit/[id]"
                options={{
                  ...pushedScreen,
                  title: "",
                }}
              />
              <Stack.Screen
                name="help"
                options={{ ...pushedScreen, title: "" }}
              />
              <Stack.Screen
                name="faq"
                options={{ ...pushedScreen, title: "" }}
              />
              <Stack.Screen
                name="service-areas"
                options={{ ...pushedScreen, title: "" }}
              />
            </Stack>
          </BookingProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
