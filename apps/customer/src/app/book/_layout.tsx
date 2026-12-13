import { router } from "expo-router";
import { Stack } from "expo-router/stack";
import { SymbolView } from "expo-symbols";
import { Pressable } from "react-native";
import type { ColorValue } from "react-native";

import { colors } from "@/theme";

const CloseButton = ({ tintColor }: { tintColor?: ColorValue }) => (
  <Pressable
    accessibilityLabel="Close booking"
    accessibilityRole="button"
    hitSlop={12}
    onPress={() => router.dismissAll()}
  >
    <SymbolView
      name="xmark"
      size={18}
      tintColor={tintColor ?? colors.text}
      weight="semibold"
    />
  </Pressable>
);

/** Plan and review always sit on top of the details card, so Back edits it. */
export const unstable_settings = { initialRouteName: "index" };

const renderCloseButton = ({ tintColor }: { tintColor?: ColorValue }) => (
  <CloseButton tintColor={tintColor} />
);

export default function BookLayout() {
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.background },
        headerBackButtonDisplayMode: "minimal",
        headerRight: renderCloseButton,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        title: "",
      }}
    />
  );
}
