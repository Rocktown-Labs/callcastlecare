import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/button";
import { PressScale } from "@/components/press-scale";
import { faqs } from "@/lib/support-content";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  answer: { ...type.body, color: colors.textMuted, marginTop: space.sm },
  content: { gap: space.sm, padding: space.page, paddingBottom: 80 },
  item: {
    backgroundColor: colors.raised,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.md,
    borderWidth: 1,
    padding: space.lg,
  },
  itemOpen: { borderColor: colors.lineStrong },
  more: { marginTop: space.xl },
  moreText: {
    ...type.callout,
    color: colors.textMuted,
    marginBottom: space.md,
    textAlign: "center",
  },
  page: { backgroundColor: colors.background },
  question: { ...type.headline, color: colors.text, flex: 1 },
  questionRow: { alignItems: "center", flexDirection: "row", gap: space.md },
  title: { ...type.display, color: colors.text, marginBottom: space.md },
});

export const FaqScreen = () => {
  const [open, setOpen] = useState<string | null>(faqs[0]?.question ?? null);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      indicatorStyle="white"
      style={styles.page}
    >
      <Text accessibilityRole="header" style={styles.title}>
        FAQ
      </Text>
      {faqs.map((faq) => {
        const isOpen = open === faq.question;
        return (
          <PressScale
            accessibilityRole="button"
            accessibilityState={{ expanded: isOpen }}
            haptic
            key={faq.question}
            onPress={() => setOpen(isOpen ? null : faq.question)}
            style={[styles.item, isOpen && styles.itemOpen]}
          >
            <View style={styles.questionRow}>
              <Text style={styles.question}>{faq.question}</Text>
              <SymbolView
                name={isOpen ? "minus" : "plus"}
                size={14}
                tintColor={colors.lime}
                weight="bold"
              />
            </View>
            {isOpen ? <Text style={styles.answer}>{faq.answer}</Text> : null}
          </PressScale>
        );
      })}
      <View style={styles.more}>
        <Text style={styles.moreText}>Still have a question?</Text>
        <Button
          label="Get help"
          onPress={() => router.push("/help")}
          tone="fill"
        />
      </View>
    </ScrollView>
  );
};
