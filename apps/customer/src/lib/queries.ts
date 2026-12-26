import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { apiRequest } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { orderDetailSchema, ordersResponseSchema } from "@/lib/orders";

const subscriptionSchema = z.object({
  cancelAtPeriodEnd: z.boolean().nullable().optional(),
  currentPeriodEnd: z.string().nullable(),
  id: z.number(),
  planCode: z.string(),
  status: z.string(),
});
export type Subscription = z.infer<typeof subscriptionSchema>;

const subscriptionsResponseSchema = z.object({
  subscriptions: z.array(subscriptionSchema),
});

export const useSession = () => authClient.useSession();

export const useOrders = (signedIn: boolean) =>
  useQuery({
    enabled: signedIn,
    queryFn: () => apiRequest("/orders", ordersResponseSchema),
    queryKey: ["orders"],
    select: (data) => data.orders,
  });

export const useOrder = (orderId: string) =>
  useQuery({
    queryFn: () => apiRequest(`/orders/${orderId}`, orderDetailSchema),
    queryKey: ["orders", orderId],
  });

export const useSubscriptions = (signedIn: boolean) =>
  useQuery({
    enabled: signedIn,
    queryFn: () => apiRequest("/subscriptions", subscriptionsResponseSchema),
    queryKey: ["subscriptions"],
    select: (data) => data.subscriptions,
  });

export const openBillingPortal = () =>
  apiRequest("/subscriptions/portal", z.object({ url: z.url() }), {
    method: "POST",
  });
