/**
 * "City, State Postcode" for display, leaving out whatever the address doesn't have — plenty of countries
 * have no states or postal codes, so those fields are optional.
 */
export function formatLocality(address: { city?: string; state?: string; postalCode?: string }): string {
  const cityAndState = [address.city, address.state].filter(Boolean).join(", ");
  return [cityAndState, address.postalCode].filter(Boolean).join(" ");
}
