import { useQueryClient } from "@tanstack/react-query";
import Constants from "expo-constants";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { ListGroup, ListRow } from "@/components/list-group";
import { TopFade } from "@/components/top-fade";
import { authClient } from "@/lib/auth-client";
import { getPlanName } from "@/lib/catalog";
import { WEB_ORIGIN } from "@/lib/checkout-url";
import { openBillingPortal, useSession, useSubscriptions } from "@/lib/queries";
import type { Subscription } from "@/lib/queries";
import { colors, radius, space, type } from "@/theme";

const AVATAR = 60;

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    backgroundColor: colors.lime,
    borderRadius: radius.pill,
    height: AVATAR,
    justifyContent: "center",
    width: AVATAR,
  },
  avatarGuest: { backgroundColor: colors.limeGlow },
  avatarText: { color: colors.limeInk, fontSize: 22, fontWeight: "800" },
  content: {
    gap: space.xxl,
    paddingBottom: 140,
    paddingHorizontal: space.page,
  },
  display: { ...type.display, color: colors.text },
  footer: {
    ...type.caption,
    color: colors.textSubtle,
    textAlign: "center",
  },
  page: { backgroundColor: colors.background },
  profile: {
    backgroundColor: colors.raised,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: space.lg,
    padding: space.xl,
  },
  profileBody: { ...type.callout, color: colors.textMuted, marginTop: 2 },
  profileName: { ...type.title, color: colors.text },
  profileRow: { alignItems: "center", flexDirection: "row", gap: space.lg },
  profileText: { flex: 1 },
  screen: { backgroundColor: colors.background, flex: 1 },
});

const openWeb = (path: string) =>
  WebBrowser.openBrowserAsync(`${WEB_ORIGIN}${path}`, {
    controlsColor: colors.lime,
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
    toolbarColor: colors.background,
  });

const initialsOf = (name: string, email: string) => {
  const words = name.trim().split(/\s+/u).filter(Boolean);
  if (words.length === 0) {
    return email.charAt(0).toUpperCase();
  }
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
});

const describePlan = (subscription: Subscription) => {
  if (subscription.status !== "active" && subscription.status !== "trialing") {
    return subscription.status.replaceAll("_", " ");
  }
  if (!subscription.currentPeriodEnd) {
    return "Active";
  }
  const date = dateFormat.format(new Date(subscription.currentPeriodEnd));
  return subscription.cancelAtPeriodEnd ? `Ends ${date}` : `Renews ${date}`;
};

export const AccountScreen = () => {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const session = useSession();
  const user = session.data?.user;
  const signedIn = Boolean(user);
  const subscriptions = useSubscriptions(signedIn);
  const [openingBilling, setOpeningBilling] = useState(false);
  const version = Constants.expoConfig?.version ?? "";

  const manageBilling = async () => {
    setOpeningBilling(true);
    try {
      const { url } = await openBillingPortal();
      await WebBrowser.openBrowserAsync(url, {
        controlsColor: colors.lime,
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
      });
    } catch {
      Alert.alert(
        "Billing isn't available",
        "We couldn't open billing right now. Try again, or get help."
      );
    } finally {
      setOpeningBilling(false);
    }
  };

  const signOut = () =>
    Alert.alert("Sign out of CastleCare?", undefined, [
      { style: "cancel", text: "Cancel" },
      {
        onPress: async () => {
          await authClient.signOut();
          queryClient.clear();
        },
        style: "destructive",
        text: "Sign out",
      },
    ]);

  const plans = subscriptions.data ?? [];

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.lg },
        ]}
        contentInsetAdjustmentBehavior="never"
        indicatorStyle="white"
        style={styles.page}
      >
        <Text accessibilityRole="header" style={styles.display}>
          Account
        </Text>

        <View style={styles.profile}>
          <View style={styles.profileRow}>
            <View style={[styles.avatar, !user && styles.avatarGuest]}>
              {user ? (
                <Text style={styles.avatarText}>
                  {initialsOf(user.name, user.email)}
                </Text>
              ) : (
                <SymbolView
                  name="person.fill"
                  size={26}
                  tintColor={colors.lime}
                />
              )}
            </View>
            <View style={styles.profileText}>
              <Text numberOfLines={1} style={styles.profileName}>
                {user ? user.name || "Your account" : "Welcome"}
              </Text>
              <Text numberOfLines={user ? 1 : 2} style={styles.profileBody}>
                {user
                  ? user.email
                  : "Sign in to follow visits, manage plans and see receipts."}
              </Text>
            </View>
          </View>
          {user ? null : (
            <Button
              label="Sign in or create account"
              onPress={() => router.push("/sign-in")}
            />
          )}
        </View>

        {signedIn ? (
          <ListGroup heading="Plans & billing">
            {plans.map((subscription) => (
              <ListRow
                accessory="none"
                detail={describePlan(subscription)}
                icon="repeat"
                key={subscription.id}
                label={getPlanName(subscription.planCode)}
              />
            ))}
            {plans.length === 0 ? (
              <ListRow
                detail="Two or three services on a set schedule"
                icon="sparkles"
                label="Start a monthly plan"
                onPress={() => router.navigate("/services")}
              />
            ) : null}
            <ListRow
              accessory="external"
              detail={
                openingBilling ? "Opening…" : "Payment method, invoices, cancel"
              }
              icon="creditcard"
              label="Manage billing"
              onPress={() => void manageBilling()}
            />
          </ListGroup>
        ) : null}

        <ListGroup heading="Support">
          <ListRow
            detail="Questions about a visit, a plan or your area"
            icon="lifepreserver"
            label="Get help"
            onPress={() => router.push("/help")}
          />
          <ListRow
            icon="questionmark.bubble"
            label="FAQ"
            onPress={() => router.push("/faq")}
          />
          <ListRow
            detail="Arkansas, starting with Central Arkansas"
            icon="map"
            label="Service areas"
            onPress={() => router.push("/service-areas")}
          />
        </ListGroup>

        <ListGroup heading="More">
          <ListRow
            accessory="external"
            detail="Join the crew"
            icon="briefcase"
            label="Work with CastleCare"
            onPress={() => void openWeb("/earn")}
          />
          <ListRow
            accessory="external"
            icon="hand.raised"
            label="Privacy"
            onPress={() => void openWeb("/privacy")}
          />
          <ListRow
            accessory="external"
            icon="doc.text"
            label="Terms"
            onPress={() => void openWeb("/terms")}
          />
          {signedIn ? (
            <ListRow
              accessory="none"
              danger
              icon="rectangle.portrait.and.arrow.right"
              label="Sign out"
              onPress={signOut}
            />
          ) : null}
        </ListGroup>

        <Text style={styles.footer}>
          CastleCare{version ? ` ${version}` : ""} · callcastlecare.com
        </Text>
      </ScrollView>
      <TopFade />
    </View>
  );
};
