import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ListGroup, ListRow } from "@/components/list-group";
import { Scrim } from "@/components/scrim";
import { SectionHeader } from "@/components/section-header";
import { getPrivateMediaSource } from "@/lib/api";
import { useBooking } from "@/lib/booking";
import { formatDollars, getService } from "@/lib/catalog";
import { serviceImages } from "@/lib/images";
import {
  ORDER_STAGES,
  formatStageTime,
  formatVisitWindow,
  getOrderStage,
  getStageIndex,
  getStageLabel,
  getStatusLine,
  getVisitPhotos,
  toServiceId,
} from "@/lib/orders";
import type { OrderDetail, OrderStage } from "@/lib/orders";
import { useOrder } from "@/lib/queries";
import { colors, radius, space, type } from "@/theme";

const DOT = 26;

const styles = StyleSheet.create({
  actions: { gap: space.sm, marginTop: space.section },
  banner: {
    ...type.callout,
    backgroundColor: colors.fill,
    borderRadius: radius.md,
    color: colors.textMuted,
    overflow: "hidden",
    padding: space.lg,
  },
  center: { padding: space.page, paddingTop: space.section },
  content: { paddingBottom: 80 },
  dot: {
    alignItems: "center",
    borderColor: colors.lineStrong,
    borderRadius: radius.pill,
    borderWidth: 2,
    height: DOT,
    justifyContent: "center",
    width: DOT,
  },
  dotCurrent: { borderColor: colors.lime },
  dotCurrentInner: {
    backgroundColor: colors.lime,
    borderRadius: radius.pill,
    height: 10,
    width: 10,
  },
  dotDone: { backgroundColor: colors.lime, borderColor: colors.lime },
  hero: { height: 300, justifyContent: "flex-end", padding: space.page },
  heroMeta: { ...type.callout, color: colors.textMuted, marginTop: 4 },
  heroTitle: { ...type.display, color: colors.text },
  page: { backgroundColor: colors.background },
  photo: {
    backgroundColor: colors.fill,
    borderCurve: "continuous",
    borderRadius: radius.md,
    height: 200,
    width: 160,
  },
  photoLabel: { ...type.eyebrow, color: colors.textSubtle, marginBottom: 6 },
  photoNote: { ...type.callout, color: colors.textMuted },
  photoRail: { gap: space.md },
  section: { marginTop: space.section, paddingHorizontal: space.page },
  stage: { flexDirection: "row", gap: space.lg },
  stageLabel: { ...type.headline, color: colors.textSubtle },
  stageLabelOn: { color: colors.text },
  stageLine: { backgroundColor: colors.line, flex: 1, minHeight: 18, width: 2 },
  stageLineDone: { backgroundColor: colors.lime },
  stageRail: { alignItems: "center" },
  stageText: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: space.lg,
    paddingTop: 2,
  },
  stageTime: { ...type.caption, color: colors.textSubtle, marginTop: 2 },
  status: { ...type.headline, color: colors.lime, marginTop: space.sm },
  timeline: {
    backgroundColor: colors.raised,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: space.xl,
    paddingBottom: space.xs,
  },
});

/** First time the order reached each stage, from its status history. */
const getStageTimes = (detail: OrderDetail) => {
  const times = new Map<OrderStage, string>();
  for (const entry of detail.customerTimeline) {
    const stage = getOrderStage(entry.key);
    if (stage && !times.has(stage)) {
      times.set(stage, entry.at);
    }
  }
  return times;
};

const StageTimeline = ({ detail }: { detail: OrderDetail }) => {
  const { order } = detail;
  const current = getStageIndex(order.status);
  const times = getStageTimes(detail);
  return (
    <View style={styles.timeline}>
      {ORDER_STAGES.map((stage, index) => {
        const done = index < current || order.status === "completed";
        const isCurrent = index === current && order.status !== "completed";
        const reached = done || isCurrent;
        const at = times.get(stage);
        return (
          <View key={stage} style={styles.stage}>
            <View style={styles.stageRail}>
              <View
                style={[
                  styles.dot,
                  done && styles.dotDone,
                  isCurrent && styles.dotCurrent,
                ]}
              >
                {done ? (
                  <SymbolView
                    name="checkmark"
                    size={12}
                    tintColor={colors.limeInk}
                    weight="heavy"
                  />
                ) : null}
                {isCurrent ? <View style={styles.dotCurrentInner} /> : null}
              </View>
              {index < ORDER_STAGES.length - 1 ? (
                <View
                  style={[styles.stageLine, done && styles.stageLineDone]}
                />
              ) : null}
            </View>
            <View style={styles.stageText}>
              <Text style={[styles.stageLabel, reached && styles.stageLabelOn]}>
                {getStageLabel(stage, order.serviceType)}
              </Text>
              {reached && at ? (
                <Text style={styles.stageTime}>{formatStageTime(at)}</Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const PhotoRail = ({ label, paths }: { label: string; paths: string[] }) => (
  <View>
    <Text style={styles.photoLabel}>{label}</Text>
    <ScrollView
      contentContainerStyle={styles.photoRail}
      horizontal
      showsHorizontalScrollIndicator={false}
    >
      {paths.map((path) => (
        <Image
          accessibilityLabel={`${label} photo`}
          contentFit="cover"
          key={path}
          source={getPrivateMediaSource(path)}
          style={styles.photo}
          transition={200}
        />
      ))}
    </ScrollView>
  </View>
);

export const VisitScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { update } = useBooking();
  const visit = useOrder(id);

  if (visit.isPending) {
    return (
      <View style={[styles.page, styles.center]}>
        <ActivityIndicator color={colors.lime} />
      </View>
    );
  }
  if (visit.isError) {
    return (
      <View style={[styles.page, styles.center]}>
        <EmptyState
          actions={
            <Button label="Try again" onPress={() => void visit.refetch()} />
          }
          body="Check your connection and try again."
          symbol="wifi.exclamationmark"
          title="Couldn't load this visit"
        />
      </View>
    );
  }

  const detail = visit.data;
  const { order } = detail;
  const serviceId = toServiceId(order.serviceType);
  const name = serviceId ? getService(serviceId).name : "Home service";
  const onPath = getStageIndex(order.status) >= 0;
  const photos = getVisitPhotos(detail);
  const hasPhotos = photos.before.length > 0 || photos.after.length > 0;
  const address = detail.address?.formattedAddress;

  const bookAgain = () => {
    if (!serviceId) {
      return;
    }
    update({
      planId: null,
      services: [serviceId],
      ...(address ? { address } : {}),
    });
    router.push("/book");
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="never"
      indicatorStyle="white"
      style={styles.page}
    >
      <View style={styles.hero}>
        {serviceId ? (
          <Image
            accessibilityIgnoresInvertColors
            contentFit="cover"
            source={serviceImages[serviceId]}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <Scrim solidAt={1} startAt={0.05} />
        <Text accessibilityRole="header" style={styles.heroTitle}>
          {name}
        </Text>
        <Text style={styles.heroMeta}>
          {formatVisitWindow(order.scheduledStartAt, order.scheduledEndAt)}
        </Text>
        <Text style={styles.status}>
          {getStatusLine(order.status, order.serviceType)}
        </Text>
      </View>

      <View style={styles.section}>
        {onPath ? (
          <StageTimeline detail={detail} />
        ) : (
          <Text style={styles.banner}>
            {order.status === "cancelled"
              ? "This visit was cancelled. Book again anytime."
              : "This visit isn’t scheduled yet. Get help if something looks wrong."}
          </Text>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader title="Before & after" />
        {hasPhotos ? (
          <View style={{ gap: space.lg }}>
            {photos.before.length > 0 ? (
              <PhotoRail label="Before" paths={photos.before} />
            ) : null}
            {photos.after.length > 0 ? (
              <PhotoRail label="After" paths={photos.after} />
            ) : null}
          </View>
        ) : (
          <Text style={styles.photoNote}>
            Your pro adds photos at the start and end of the visit. They’ll show
            up here.
          </Text>
        )}
      </View>

      <View style={styles.section}>
        <ListGroup heading="Details">
          {address ? (
            <ListRow
              accessory="none"
              icon="mappin.and.ellipse"
              label={address}
            />
          ) : null}
          <ListRow
            accessory="none"
            icon="clock"
            label="Arrival window"
            value={
              formatVisitWindow(
                order.scheduledStartAt,
                order.scheduledEndAt
              ).split(" · ")[1] ?? "TBD"
            }
          />
          <ListRow
            accessory="none"
            icon="creditcard"
            label="Total"
            value={formatDollars(order.totalPriceCents)}
          />
          {order.tipAmountCents > 0 ? (
            <ListRow
              accessory="none"
              icon="heart"
              label="Tip"
              value={formatDollars(order.tipAmountCents)}
            />
          ) : null}
        </ListGroup>

        <View style={styles.actions}>
          {serviceId ? (
            <Button
              icon="arrow.clockwise"
              label="Book again"
              onPress={bookAgain}
            />
          ) : null}
          <Button
            label="Get help with this visit"
            onPress={() =>
              router.push({
                params: { orderId: String(order.id) },
                pathname: "/help",
              })
            }
            tone="fill"
          />
        </View>
      </View>
    </ScrollView>
  );
};
