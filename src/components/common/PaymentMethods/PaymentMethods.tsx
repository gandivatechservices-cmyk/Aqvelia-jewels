import styles from "./PaymentMethods.module.css";

export type PaymentMethod = {
  name: string;
  /** Logo file in /public. */
  src: string;
  /** "card": the artwork is already a full card. "wordmark": a logo without a background, shown on a white card. */
  kind?: "card" | "wordmark";
};

/** The payment options the store accepts. Add a logo to /public/assets/images/payments and list it here. */
export const PAYMENT_METHODS: PaymentMethod[] = [
  { name: "Visa", src: "/assets/images/payments/visa.svg", kind: "card" },
  { name: "Mastercard", src: "/assets/images/payments/mastercard.svg", kind: "card" },
  { name: "UPI", src: "/assets/images/payments/upi.svg", kind: "wordmark" },
  { name: "RuPay", src: "/assets/images/payments/rupay.svg", kind: "wordmark" },
];

/** Row of payment card logos, all the same size. */
export function PaymentMethods({
  methods = PAYMENT_METHODS,
  label = "Secure payments accepted",
  className = "",
}: {
  methods?: PaymentMethod[];
  label?: string;
  className?: string;
}) {
  return (
    <ul className={`${styles.list} ${className}`} aria-label={label}>
      {methods.map((method) => (
        <li key={method.name} className={`${styles.card} ${method.kind === "wordmark" ? styles.wordmark : ""}`} title={method.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={method.src} alt={method.name} className={styles.logo} loading="lazy" draggable={false} />
        </li>
      ))}
    </ul>
  );
}
