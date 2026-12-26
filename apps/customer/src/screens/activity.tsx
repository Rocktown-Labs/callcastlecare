import { router } from "expo-router";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ListGroup } from "@/components/list-group";
import { SectionHeader } from "@/components/section-header";
import { TopFade } from "@/components/top-fade";
import { OpenVisitCard, PastVisitRow } from "@/components/visit-cards";
import { useBooking } from "@/lib/booking";
import { splitOrders, toServiceId } from "@/lib/orders";
import type { Order } from "@/lib/orders";
import { useOrders, useSession } from "@/lib/queries";
import { colors, space, type } from "@/theme";

const styles = StyleSheet.create({
  content: {
    gap: space.lg,
    paddingBottom: 140,
    paddingHorizontal: space.page,
    paddingTop: space.lg,
  },
  display: { ...type.display, color: colors.text },
  intro: { ...type.body, color: colors.textMuted, marginTop: 4 },
  loading: { paddingVertical: space.section },
  page: { backgroundColor: colors.background },
  screen: { backgroundColor: colors.background, flex: 1 },
  section: { gap: space.md, marginTop: space.lg },
  top: { marginBottom: space.sm },
});

const book = () => router.push("/book");

export const ActivityScreen = () => {
  const insets = useSafeAreaInsets();
  const { update } = useBooking();
  const session = useSession();
  const signedIn = Boolean(session.data?.user);
  const orders = useOrders(signedIn);

  /** Same service again; address and time are picked fresh on the card. */
  const bookAgain = (order: Order) => {
    const id = toServiceId(order.serviceType);
    if (id) {
      update({ planId: null, services: [id] });
      router.push("/book");
    }
  };

  const renderBody = () => {
    if (session.isPending || (signedIn && orders.isPending)) {
      return <ActivityIndicator color={colors.lime} style={styles.loading} />;
    }
    if (!signedIn) {
      return (
        <EmptyState
          actions={
            <>
              <Button label="Sign in" onPress={() => router.push("/sign-in")} />
              <Button label="Book a service" onPress={book} tone="fill" />
            </>
          }
          body="Sign in to follow your visits, see before and after photos, and book again in two taps."
          symbol="calendar.badge.clock"
          title="Your visits live here"
        />
      );
    }
    if (orders.isError) {
      return (
        <EmptyState
          actions={
            <Button label="Try again" onPress={() => void orders.refetch()} />
          }
          body="Check your connection and try again."
          symbol="wifi.exclamationmark"
          title="Couldn't load your visits"
        />
      );
    }
    const { open, past } = splitOrders(orders.data ?? []);
    if (open.length === 0 && past.length === 0) {
      return (
        <EmptyState
          actions={<Button label="Book a service" onPress={book} />}
          body="When you book, your visit shows up here with each step, from booked to done."
          symbol="sparkles"
          title="No visits yet"
        />
      );
    }
    return (
      <>
        {open.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Upcoming" />
            {open.map((order) => (
              <OpenVisitCard key={order.id} order={order} />
            ))}
          </View>
        ) : null}
        {past.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Past visits" />
            <ListGroup>
              {past.map((order) => (
                <PastVisitRow
                  key={order.id}
                  onBookAgain={bookAgain}
                  order={order}
                />
              ))}
            </ListGroup>
          </View>
        ) : null}
      </>
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.lg },
        ]}
        contentInsetAdjustmentBehavior="never"
        indicatorStyle="white"
        refreshControl={
          signedIn ? (
            <RefreshControl
              onRefresh={() => void orders.refetch()}
              refreshing={orders.isRefetching}
              tintColor={colors.lime}
            />
          ) : undefined
        }
        style={styles.page}
      >
        <View style={styles.top}>
          <Text accessibilityRole="header" style={styles.display}>
            Activity
          </Text>
          <Text style={styles.intro}>Upcoming visits and past jobs.</Text>
        </View>
        {renderBody()}
      </ScrollView>
      <TopFade />
    </View>
  );
};
