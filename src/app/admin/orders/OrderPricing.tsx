"use client";

import { GiftOutlined, TagOutlined, TruckOutlined } from "@ant-design/icons";
import { Alert, Card, Descriptions, Divider, Flex, Statistic, Tag, Typography } from "antd";
import { formatPrice } from "../../../utility/formatMoney";
import { paidInOtherCurrency, storeAmount } from "../../../utility/orderAmounts";
import type { Order } from "utility/services";

const FALLBACK_REASONS = {
  cash_on_delivery: "cash on delivery is collected in the store currency",
  exchange_rate_unavailable: "no exchange rate was available",
  payment_account_declined: "the payment account didn't accept that currency",
} as const;

/**
 * Price breakdown for an order, including the coupon/offer that was applied (if any). Amounts are in the store
 * currency; an order paid in another currency also shows what the shopper paid and the rate used.
 */
export function OrderPricing({ order, storeCurrency }: { order: Order; storeCurrency: string }) {
  const money = (amount: number) => {
    const shown = storeAmount(order, amount, storeCurrency);
    return formatPrice(shown.amount, shown.currency);
  };
  const paidOther = paidInOtherCurrency(order, storeCurrency);
  const freeUnits = (order.items || []).reduce((sum, item) => sum + (item.freeQty || 0), 0);
  const offer = order.appliedOffer;
  const code = offer?.code || order.couponCode;
  const hasOffer = Boolean(offer || code || order.discountAmount > 0 || freeUnits > 0);
  const delivery = order.deliveryFee ?? 0;
  const fx = order.currencyMetadata;

  return (
    <Card size="small" title={<span style={{ fontSize: 13 }}>Payment summary</span>} style={{ height: "100%" }} styles={{ header: { background: "#FAF8F4", color: "#8E662F" } }}>
      <Descriptions
        column={1}
        size="small"
        styles={{ label: { fontSize: 12 }, content: { fontSize: 12 } }}
        items={[
          { key: "subtotal", label: "Subtotal", children: money(order.subtotal) },
          { key: "delivery", label: "Delivery", children: delivery > 0 ? money(delivery) : "Free" },
          ...(order.discountAmount > 0
            ? [
                {
                  key: "discount",
                  label: "Discount",
                  children: (
                    <Typography.Text type="success">-{money(order.discountAmount)}</Typography.Text>
                  ),
                },
              ]
            : []),
          ...(freeUnits > 0
            ? [{ key: "free", label: "Free items", children: <Tag icon={<GiftOutlined />} color="gold">{freeUnits} free</Tag> }]
            : []),
          ...(offer?.freeDelivery
            ? [{ key: "freeDelivery", label: "Free delivery", children: <Tag icon={<TruckOutlined />} color="green">by offer</Tag> }]
            : []),
          // Orders charged in the shopper's currency keep the rate and the store-currency equivalent
          ...(fx?.converted && fx.fxRate
            ? [
                {
                  key: "fx",
                  label: "Exchange rate",
                  children: `1 ${fx.storeCurrency} = ${fx.fxRate} ${fx.chargeCurrency}${fx.fxRateSource ? ` (${fx.fxRateSource})` : ""}`,
                },
              ]
            : []),
          ...(paidOther
            ? [{ key: "paid", label: `Paid in ${order.currency}`, children: <strong>{formatPrice(order.total, order.currency)}</strong> }]
            : []),
          ...(fx?.fallbackReason && fx.requestedCurrency
            ? [
                {
                  key: "fxFallback",
                  label: "Shopper chose",
                  children: `${fx.requestedCurrency} — charged in ${fx.chargeCurrency} (${FALLBACK_REASONS[fx.fallbackReason]})`,
                },
              ]
            : []),
        ]}
      />

      {hasOffer && (
        <Alert
          type="success"
          showIcon
          icon={<TagOutlined />}
          style={{ marginTop: 4, padding: "6px 10px", fontSize: 12 }}
          title={
            <Flex justify="space-between" align="center" gap={8} wrap>
              <strong style={{ fontSize: 12 }}>{code || "Offer applied automatically"}</strong>
            </Flex>
          }
        />
      )}

      <Divider style={{ margin: "8px 0" }} />

      <Flex justify="space-between" align="center">
        <Typography.Text strong style={{ fontSize: 12 }}>Total</Typography.Text>
        <Statistic value={money(order.total)} styles={{ content: { fontSize: 16, lineHeight: 1.2 } }} />
      </Flex>

      {order.totalRefunded > 0 && (
        <Flex justify="space-between" style={{ marginTop: 8 }}>
          <Typography.Text type="secondary">Refunded</Typography.Text>
          <Typography.Text type="danger">{money(order.totalRefunded)}</Typography.Text>
        </Flex>
      )}
    </Card>
  );
}
