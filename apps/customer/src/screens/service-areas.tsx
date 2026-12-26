import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/button";
import { serviceCities } from "@/lib/support-content";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  body: { ...type.body, color: colors.textMuted, marginTop: space.sm },
  card: {
    backgroundColor: colors.raised,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.xl,
  },
  chip: {
    alignItems: "center",
    backgroundColor: colors.fill,
    borderRadius: radius.pill,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: { ...type.callout, color: colors.text, fontWeight: "600" },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
    marginTop: space.xl,
  },
  content: { gap: space.xl, padding: space.page, paddingBottom: 80 },
  eyebrow: { ...type.eyebrow, color: colors.lime },
  page: { backgroundColor: colors.background },
  state: { ...type.display, color: colors.text, marginTop: space.sm },
  title: { ...type.display, color: colors.text },
});

export const ServiceAreasScreen = () => (
  <ScrollView
    contentContainerStyle={styles.content}
    contentInsetAdjustmentBehavior="automatic"
    indicatorStyle="white"
    style={styles.page}
  >
    <Text accessibilityRole="header" style={styles.title}>
      Service areas
    </Text>
    <View style={styles.card}>
      <Text style={styles.eyebrow}>Now serving</Text>
      <Text style={styles.state}>Arkansas</Text>
      <Text style={styles.body}>
        Central Arkansas comes first. We add cities as the crew grows.
      </Text>
      <View style={styles.chips}>
        {serviceCities.map((city) => (
          <View key={city} style={styles.chip}>
            <SymbolView name="mappin" size={12} tintColor={colors.lime} />
            <Text style={styles.chipText}>{city}</Text>
          </View>
        ))}
      </View>
    </View>
    <Button
      label="Ask for your city"
      onPress={() =>
        router.push({ params: { topic: "area" }, pathname: "/help" })
      }
      tone="fill"
    />
  </ScrollView>
);
