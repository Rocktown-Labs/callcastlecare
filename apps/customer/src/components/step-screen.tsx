import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { colors, space, type } from "@/theme";

const styles = StyleSheet.create({
  body: { gap: space.md, marginTop: space.xxl },
  content: { padding: space.page, paddingBottom: space.section },
  footer: {
    backgroundColor: colors.background,
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.page,
    paddingTop: space.md,
  },
  progress: { flexDirection: "row", gap: 6, marginBottom: space.xl },
  root: { backgroundColor: colors.background, flex: 1 },
  segment: {
    backgroundColor: colors.fillPressed,
    borderRadius: 2,
    flex: 1,
    height: 4,
  },
  segmentDone: { backgroundColor: colors.lime },
  subtitle: { ...type.body, color: colors.textMuted, marginTop: space.sm },
  title: { ...type.display, color: colors.text },
});

interface StepScreenProps {
  children: ReactNode;
  continueDisabled?: boolean;
  continueLabel?: string;
  onContinue: () => void;
  step: number;
  subtitle?: string;
  title: string;
  totalSteps: number;
}

/** Booking step shell: big title, scrolling body, pinned continue button. */
export const StepScreen = ({
  children,
  continueDisabled = false,
  continueLabel = "Continue",
  onContinue,
  step,
  subtitle,
  title,
  totalSteps,
}: StepScreenProps) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="interactive"
        indicatorStyle="white"
        keyboardShouldPersistTaps="handled"
      >
        <View
          accessibilityLabel={`Step ${step} of ${totalSteps}`}
          style={styles.progress}
        >
          {Array.from({ length: totalSteps }, (_, index) => (
            <View
              key={index}
              style={[styles.segment, index < step && styles.segmentDone]}
            />
          ))}
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        <View style={styles.body}>{children}</View>
      </ScrollView>
      <View
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}
      >
        <Button
          disabled={continueDisabled}
          icon="arrow.right"
          label={continueLabel}
          onPress={onContinue}
        />
      </View>
    </View>
  );
};
