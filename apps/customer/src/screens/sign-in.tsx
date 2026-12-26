import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { Button } from "@/components/button";
import { authClient } from "@/lib/auth-client";
import { colors, radius, space, type } from "@/theme";

const CODE_LENGTH = 6;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

const styles = StyleSheet.create({
  body: { ...type.body, color: colors.textMuted, marginTop: space.sm },
  box: {
    alignItems: "center",
    backgroundColor: colors.fill,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.sm,
    borderWidth: 1.5,
    flex: 1,
    height: 60,
    justifyContent: "center",
  },
  boxActive: { borderColor: colors.lime },
  boxDigit: {
    color: colors.text,
    fontSize: 26,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
  },
  boxes: { flexDirection: "row", gap: space.sm },
  emailStrong: { color: colors.text, fontWeight: "700" },
  error: { ...type.callout, color: colors.danger },
  form: { gap: space.lg, marginTop: space.xxl },
  hiddenInput: { height: 1, opacity: 0, position: "absolute", width: 1 },
  icon: {
    alignItems: "center",
    backgroundColor: colors.limeGlow,
    borderRadius: radius.pill,
    height: 52,
    justifyContent: "center",
    marginBottom: space.lg,
    width: 52,
  },
  input: {
    ...type.body,
    backgroundColor: colors.fill,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.text,
    fontSize: 17,
    height: 56,
    paddingHorizontal: space.lg,
  },
  link: { ...type.callout, color: colors.lime, fontWeight: "700" },
  links: { flexDirection: "row", justifyContent: "space-between" },
  root: { flex: 1, padding: space.xxl, paddingTop: space.section },
  title: { ...type.display, color: colors.text },
});

type Step = "email" | "code";

const NETWORK_ERROR =
  "We couldn’t reach CastleCare. Check your connection and try again.";

/**
 * Email-code sign-in: no password to forget, and the same code creates an
 * account for someone new. Matches the email OTP the web sign-in offers.
 */
export const SignInScreen = () => {
  const queryClient = useQueryClient();
  const codeRef = useRef<TextInput>(null);
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const trimmedEmail = email.trim().toLowerCase();

  const sendCode = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email: trimmedEmail,
        type: "sign-in",
      });
      if (result.error) {
        setError("We couldn’t send a code. Check the email and try again.");
        return;
      }
      setCode("");
      setStep("code");
    } catch {
      // Network failures reject instead of returning an error object.
      setError(NETWORK_ERROR);
    } finally {
      setLoading(false);
    }
  };

  const verify = async (otp: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await authClient.signIn.emailOtp({
        email: trimmedEmail,
        otp,
      });
      if (result.error) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setError("That code didn’t work. Check it, or send a new one.");
        setCode("");
        return;
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries();
      router.back();
    } catch {
      // Network failures reject instead of returning an error object.
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(NETWORK_ERROR);
      setCode("");
    } finally {
      setLoading(false);
    }
  };

  const onCodeChange = (value: string) => {
    const digits = value.replaceAll(/\D/gu, "").slice(0, CODE_LENGTH);
    setCode(digits);
    if (digits.length === CODE_LENGTH) {
      void verify(digits);
    }
  };

  if (step === "code") {
    return (
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <View style={styles.icon}>
          <SymbolView name="envelope.badge" size={24} tintColor={colors.lime} />
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          Check your email
        </Text>
        <Text style={styles.body}>
          Enter the 6-digit code we sent to{" "}
          <Text style={styles.emailStrong}>{trimmedEmail}</Text>.
        </Text>

        <View style={styles.form}>
          <Pressable
            accessibilityLabel={`Code, ${code.length} of ${CODE_LENGTH} digits`}
            onPress={() => codeRef.current?.focus()}
            style={styles.boxes}
          >
            {Array.from({ length: CODE_LENGTH }, (_, index) => (
              <View
                key={index}
                style={[styles.box, index === code.length && styles.boxActive]}
              >
                <Text style={styles.boxDigit}>{code[index] ?? ""}</Text>
              </View>
            ))}
          </Pressable>
          <TextInput
            autoComplete="one-time-code"
            autoFocus
            caretHidden
            keyboardAppearance="dark"
            keyboardType="number-pad"
            maxLength={CODE_LENGTH}
            onChangeText={onCodeChange}
            ref={codeRef}
            style={styles.hiddenInput}
            textContentType="oneTimeCode"
            value={code}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button
            disabled={code.length < CODE_LENGTH}
            label="Sign in"
            loading={loading}
            onPress={() => void verify(code)}
          />
          <View style={styles.links}>
            <Text
              accessibilityRole="button"
              onPress={() => {
                setError(null);
                setStep("email");
              }}
              style={styles.link}
            >
              Use another email
            </Text>
            <Text
              accessibilityRole="button"
              onPress={() => void sendCode()}
              style={styles.link}
            >
              Send a new code
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <View style={styles.icon}>
        <SymbolView
          name="person.crop.circle"
          size={26}
          tintColor={colors.lime}
        />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        Sign in to CastleCare
      </Text>
      <Text style={styles.body}>
        We’ll email you a 6-digit code. New here? The same code sets up your
        account.
      </Text>

      <View style={styles.form}>
        <TextInput
          accessibilityLabel="Email"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          autoFocus
          enterKeyHint="send"
          inputMode="email"
          keyboardAppearance="dark"
          onChangeText={setEmail}
          onSubmitEditing={() => {
            if (EMAIL_PATTERN.test(trimmedEmail)) {
              void sendCode();
            }
          }}
          placeholder="you@example.com"
          placeholderTextColor={colors.textSubtle}
          selectionColor={colors.lime}
          style={styles.input}
          textContentType="emailAddress"
          value={email}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button
          disabled={!EMAIL_PATTERN.test(trimmedEmail)}
          label="Email me a code"
          loading={loading}
          onPress={() => void sendCode()}
        />
      </View>
    </KeyboardAvoidingView>
  );
};
