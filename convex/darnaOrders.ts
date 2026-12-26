import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalAction, internalQuery } from "./_generated/server";

/**
 * Sends every new order to the Electro Darna admin.
 * Convex env: ELECTRODARNA_ORDERS_URL (full URL, https://<deployment>.convex.site/api/site-orders),
 * ELECTRODARNA_ORDERS_KEY (this shop's own key). Without them the shop works as usual and sends nothing.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const RETRY_DELAYS = [MINUTE, 5 * MINUTE, 30 * MINUTE, 2 * HOUR, 12 * HOUR, 24 * HOUR];
const RESEND_SPACING_MS = 200;

type OrderFields = Pick<
  Doc<"orders">,
  "_creationTime" | "number" | "fullName" | "phone" | "email" | "city" | "address" | "customerNote" | "subtotal" | "shippingFee" | "total" | "items"
>;

/** Amounts are stored in centimes here; Electro Darna expects MAD. */
const mad = (centimes: number) => centimes / 100;

/** Body expected by Electro Darna. The staff's internal note is never sent. */
export function toDarnaOrder(o: OrderFields) {
  return {
    number: o.number,
    createdAt: Math.round(o._creationTime),
    customer: {
      name: o.fullName,
      phone: o.phone,
      city: o.city,
      address: o.address,
      ...(o.email ? { email: o.email } : {}),
      ...(o.customerNote ? { note: o.customerNote } : {}),
    },
    items: o.items.map((i) => ({
      name: i.name,
      ...(i.sku ? { sku: i.sku } : {}),
      quantity: i.quantity,
      unitPrice: mad(i.unitPrice),
      lineTotal: mad(i.lineTotal),
    })),
    subtotal: mad(o.subtotal),
    discount: 0, // this shop has no order discount
    deliveryFee: mad(o.shippingFee),
    total: mad(o.total),
    paymentMethod: "cod", // the only method in the schema (CASH_ON_DELIVERY)
  };
}

type DarnaOrder = ReturnType<typeof toDarnaOrder>;

export const read = internalQuery({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }): Promise<DarnaOrder | null> => {
    const order = await ctx.db.get(orderId);
    return order && toDarnaOrder(order);
  },
});

/** Scheduled by orders.create. Electro Darna ignores a number it already has, so sending twice is safe. */
export const send = internalAction({
  args: { orderId: v.id("orders"), attempt: v.optional(v.number()) },
  handler: async (ctx, { orderId, attempt = 0 }): Promise<null> => {
    const url = process.env.ELECTRODARNA_ORDERS_URL;
    const key = process.env.ELECTRODARNA_ORDERS_KEY;
    if (!url || !key) {
      console.log("Electro Darna orders: ELECTRODARNA_ORDERS_URL / ELECTRODARNA_ORDERS_KEY not set, order not sent.");
      return null;
    }
    const order = await ctx.runQuery(internal.darnaOrders.read, { orderId });
    if (!order) return null;

    let problem: string;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(order),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) return null;
      if (res.status === 400) {
        console.error(`Electro Darna refused order ${order.number}: ${(await res.text()).slice(0, 300)}`);
        return null;
      }
      problem = `HTTP ${res.status}`;
    } catch (err) {
      problem = err instanceof Error ? err.name : "network error";
    }

    if (attempt < RETRY_DELAYS.length) {
      await ctx.scheduler.runAfter(RETRY_DELAYS[attempt], internal.darnaOrders.send, { orderId, attempt: attempt + 1 });
    } else {
      console.error(`Electro Darna did not receive order ${order.number} after ${attempt + 1} attempts (${problem}).`);
    }
    return null;
  },
});

export const pageSince = internalQuery({
  args: { since: v.number(), cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { since, cursor }): Promise<{ ids: Id<"orders">[]; cursor: string; isDone: boolean }> => {
    const res = await ctx.db
      .query("orders")
      .withIndex("by_creation_time", (q) => q.gte("_creationTime", since))
      .paginate({ cursor, numItems: 100 });
    return { ids: res.page.map((o) => o._id), cursor: res.continueCursor, isDone: res.isDone };
  },
});

/**
 * Sends again every order created since a time in ms (orders missed before the keys were set). Safe to repeat.
 *   npx convex run darnaOrders:resend '{"since":1798250000000}'
 */
export const resend = internalAction({
  args: { since: v.number() },
  handler: async (ctx, { since }): Promise<{ scheduled: number }> => {
    let scheduled = 0;
    let cursor: string | null = null;
    for (;;) {
      const page: { ids: Id<"orders">[]; cursor: string; isDone: boolean } = await ctx.runQuery(internal.darnaOrders.pageSince, { since, cursor });
      for (const orderId of page.ids) await ctx.scheduler.runAfter(RESEND_SPACING_MS * scheduled++, internal.darnaOrders.send, { orderId });
      if (page.isDone) return { scheduled };
      cursor = page.cursor;
    }
  },
});
