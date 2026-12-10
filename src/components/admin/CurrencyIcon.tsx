import { getCurrencySymbol } from "utility/formatMoney";

/**
 * A money icon that shows the currency's own symbol (₹, $, £, €) in a circle, in place of a fixed dollar icon.
 * Sized and coloured like the antd icons next to it (1em, currentColor). Without a currency it uses the store's.
 */
export function CurrencyIcon({ currency }: { currency?: string | null }) {
  const symbol = getCurrencySymbol(currency) || "¤";
  return (
    <span
      role="img"
      aria-hidden="true"
      className="anticon"
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "1em",
        height: "1em",
        border: "0.08em solid currentColor",
        borderRadius: "50%",
        fontSize: "inherit",
        lineHeight: 1,
        verticalAlign: "-0.125em",
      }}
    >
      <span style={{ fontSize: symbol.length > 1 ? "0.42em" : "0.6em", fontWeight: 600 }}>{symbol}</span>
    </span>
  );
}
