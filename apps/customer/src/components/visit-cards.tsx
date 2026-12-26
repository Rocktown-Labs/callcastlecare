import { Image } from "expo-image";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/button";
import { PressScale } from "@/components/press-scale";
import { formatDollars, getService } from "@/lib/catalog";
import { serviceImages } from "@/lib/images";
import {
  ORDER_STAGES,
  formatVisitWindow,
  getStageIndex,
  getStatusLine,
  toServiceId,
} from "@/lib/orders";
import type { Order } from "@/lib/orders";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.raised,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: space.lg,
  },
  cardTop: { alignItems: "center", flexDirection: "row", gap: space.md },
  meta: { ...type.caption, color: colors.textMuted, marginTop: 2 },
  name: { ...type.headline, color: colors.text },
  pastStatus: { ...type.caption, color: colors.textSubtle, marginTop: 2 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  segment: {
    backgroundColor: colors.fillPressed,
    borderRadius: 2,
    flex: 1,
    height: 4,
  },
  segmentDone: { backgroundColor: colors.lime },
  segments: { flexDirection: "row", gap: 4, marginTop: space.lg },
  stage: { ...type.callout, color: colors.lime, fontWeight: "700" },
  stageRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: space.sm,
  },
  stageStep: { ...type.caption, color: colors.textSubtle },
  text: { flex: 1 },
  thumb: {
    borderCurve: "continuous",
    borderRadius: radius.sm,
    height: 52,
    width: 52,
  },
  thumbSmall: { borderRadius: 10, height: 44, width: 44 },
});

const serviceName = (serviceType: string) => {
  const id = toServiceId(serviceType);
  return id ? getService(id).name : "Home service";
};

const VisitThumb = ({
  serviceType,
  small = false,
}: {
  serviceType: string;
  small?: boolean;
}) => {
  const id = toServiceId(serviceType);
  if (!id) {
    return null;
  }
  return (
    <Image
      accessibilityIgnoresInvertColors
      contentFit="cover"
      source={serviceImages[id]}
      style={[styles.thumb, small && styles.thumbSmall]}
    />
  );
};

/** An upcoming or in-progress visit: when, and which of the 5 stages it's at. */
export const OpenVisitCard = ({ order }: { order: Order }) => {
  const stageIndex = getStageIndex(order.status);
  const statusLine = getStatusLine(order.status, order.serviceType);
  return (
    <PressScale
      accessibilityHint="Opens the visit"
      accessibilityLabel={`${serviceName(order.serviceType)}, ${formatVisitWindow(order.scheduledStartAt, order.scheduledEndAt)}, ${statusLine}`}
      accessibilityRole="button"
      haptic
      onPress={() => router.push(`/visit/${order.id}`)}
      style={styles.card}
    >
      <View style={styles.cardTop}>
        <VisitThumb serviceType={order.serviceType} />
        <View style={styles.text}>
          <Text style={styles.name}>{serviceName(order.serviceType)}</Text>
          <Text style={styles.meta}>
            {formatVisitWindow(order.scheduledStartAt, order.scheduledEndAt)}
          </Text>
        </View>
      </View>
      {stageIndex >= 0 ? (
        <View style={styles.segments}>
          {ORDER_STAGES.map((stage, index) => (
            <View
              key={stage}
              style={[
                styles.segment,
                index <= stageIndex && styles.segmentDone,
              ]}
            />
          ))}
        </View>
      ) : null}
      <View style={styles.stageRow}>
        <Text style={styles.stage}>{statusLine}</Text>
        {stageIndex >= 0 ? (
          <Text style={styles.stageStep}>
            {stageIndex + 1} of {ORDER_STAGES.length}
          </Text>
        ) : null}
      </View>
    </PressScale>
  );
};

interface PastVisitRowProps {
  onBookAgain: (order: Order) => void;
  order: Order;
}

/** A finished visit with a one-tap Book again. */
export const PastVisitRow = ({ onBookAgain, order }: PastVisitRowProps) => {
  const [day] = formatVisitWindow(order.scheduledStartAt, null).split(" · ");
  const canRebook = toServiceId(order.serviceType) !== null;
  const done = order.status === "completed";
  return (
    <PressScale
      accessibilityRole="button"
      onPress={() => router.push(`/visit/${order.id}`)}
      style={styles.row}
    >
      <VisitThumb serviceType={order.serviceType} small />
      <View style={styles.text}>
        <Text style={styles.name}>{serviceName(order.serviceType)}</Text>
        <Text style={done ? styles.meta : styles.pastStatus}>
          {done
            ? `${day} · ${formatDollars(order.totalPriceCents)}`
            : `${day} · ${getStatusLine(order.status, order.serviceType)}`}
        </Text>
      </View>
      {canRebook ? (
        <Button
          compact
          label="Book again"
          onPress={() => onBookAgain(order)}
          tone="soft"
        />
      ) : null}
    </PressScale>
  );
};
