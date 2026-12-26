import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { z } from "zod";

import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { PressScale } from "@/components/press-scale";
import { apiRequest } from "@/lib/api";
import { useSession } from "@/lib/queries";
import { colors, radius, space, type } from "@/theme";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
/** Matches the support API's limits. */
const MIN_NAME = 2;
const MIN_MESSAGE = 10;

const styles = StyleSheet.create({
  content: { gap: space.lg, padding: space.page, paddingBottom: 80 },
  error: { ...type.callout, color: colors.danger },
  field: { gap: 6 },
  input: {
    ...type.body,
    backgroundColor: colors.fill,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.text,
    minHeight: 52,
    paddingHorizontal: space.lg,
    paddingVertical: 14,
  },
  intro: { ...type.body, color: colors.textMuted },
  label: { ...type.eyebrow, color: colors.textSubtle, marginLeft: space.xs },
  message: { minHeight: 140, textAlignVertical: "top" },
  page: { backgroundColor: colors.background, flex: 1 },
  title: { ...type.display, color: colors.text },
  topic: {
    alignItems: "center",
    backgroundColor: colors.fill,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.md,
    borderWidth: 1.5,
    flex: 1,
    gap: 6,
    paddingVertical: space.md,
  },
  topicOn: { backgroundColor: colors.limeGlow, borderColor: colors.lime },
  topicText: { ...type.caption, color: colors.text, fontWeight: "700" },
  topics: { flexDirection: "row", gap: space.sm },
});

const topics = [
  {
    id: "visit",
    label: "A visit",
    requestType: "dashboard_help",
    symbol: "calendar",
  },
  {
    id: "question",
    label: "A question",
    requestType: "help",
    symbol: "questionmark.bubble",
  },
  { id: "area", label: "My area", requestType: "service_area", symbol: "map" },
] as const;
type TopicId = (typeof topics)[number]["id"];

const isTopic = (value: string | undefined): value is TopicId =>
  topics.some((topic) => topic.id === value);

/** Sends a help request to the same admin queue as callcastlecare.com/help. */
export const HelpScreen = () => {
  const params = useLocalSearchParams<{ orderId?: string; topic?: string }>();
  const user = useSession().data?.user;
  const orderId = params.orderId ? Number(params.orderId) : null;
  const [topic, setTopic] = useState<TopicId>(() => {
    if (isTopic(params.topic)) {
      return params.topic;
    }
    return orderId ? "visit" : "question";
  });
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [message, setMessage] = useState(
    orderId ? `About visit #${orderId}: ` : ""
  );
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ready =
    name.trim().length >= MIN_NAME &&
    EMAIL_PATTERN.test(email.trim()) &&
    message.trim().length >= MIN_MESSAGE;

  const send = async () => {
    const requestType =
      topics.find((item) => item.id === topic)?.requestType ?? "help";
    setSending(true);
    setError(null);
    try {
      await apiRequest("/support", z.unknown(), {
        body: JSON.stringify({
          email: email.trim(),
          message: message.trim(),
          name: name.trim(),
          orderId,
          requestType,
          sourcePath: "/app/help",
        }),
        method: "POST",
      });
      setSent(true);
    } catch {
      setError("That didn’t send. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <ScrollView
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        style={styles.page}
      >
        <EmptyState
          actions={<Button label="Done" onPress={() => router.back()} />}
          body={`We’ll reply to ${email.trim()}.`}
          symbol="checkmark.circle"
          title="Got it"
        />
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        indicatorStyle="white"
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
      >
        <Text accessibilityRole="header" style={styles.title}>
          Get help
        </Text>
        <Text style={styles.intro}>
          Tell us what’s going on and we’ll reply by email.
        </Text>

        <View style={styles.topics}>
          {topics.map((item) => {
            const selected = item.id === topic;
            return (
              <PressScale
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                haptic
                key={item.id}
                onPress={() => setTopic(item.id)}
                style={[styles.topic, selected && styles.topicOn]}
              >
                <SymbolView
                  name={item.symbol}
                  size={18}
                  tintColor={selected ? colors.lime : colors.textMuted}
                />
                <Text style={styles.topicText}>{item.label}</Text>
              </PressScale>
            );
          })}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            autoComplete="name"
            keyboardAppearance="dark"
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={colors.textSubtle}
            selectionColor={colors.lime}
            style={styles.input}
            textContentType="name"
            value={name}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            inputMode="email"
            keyboardAppearance="dark"
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.textSubtle}
            selectionColor={colors.lime}
            style={styles.input}
            textContentType="emailAddress"
            value={email}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Message</Text>
          <TextInput
            keyboardAppearance="dark"
            multiline
            onChangeText={setMessage}
            placeholder={
              topic === "area"
                ? "Your city or ZIP, and which services you want"
                : "What can we help with?"
            }
            placeholderTextColor={colors.textSubtle}
            selectionColor={colors.lime}
            style={[styles.input, styles.message]}
            value={message}
          />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button
          disabled={!ready}
          label="Send"
          loading={sending}
          onPress={() => void send()}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};
