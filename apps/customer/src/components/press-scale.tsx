import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { Pressable } from "react-native";
import type { PressableProps, StyleProp, ViewStyle } from "react-native";
import {
  createAnimatedComponent,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { pressSpring } from "@/theme";

const AnimatedPressable = createAnimatedComponent(Pressable);

const PRESSED_SCALE = 0.97;

interface PressScaleProps extends Omit<PressableProps, "style" | "children"> {
  children: ReactNode;
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Scales on touch-down (not release) so taps feel immediate. */
export const PressScale = ({
  children,
  haptic = false,
  onPressIn,
  onPressOut,
  onPress,
  style,
  ...rest
}: PressScaleProps) => {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  return (
    <AnimatedPressable
      {...rest}
      onPress={(event) => {
        if (haptic) {
          void Haptics.selectionAsync();
        }
        onPress?.(event);
      }}
      onPressIn={(event) => {
        scale.set(withSpring(PRESSED_SCALE, pressSpring));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.set(withSpring(1, pressSpring));
        onPressOut?.(event);
      }}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
};
