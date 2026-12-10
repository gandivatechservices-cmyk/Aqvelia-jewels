"use client";

import { Input, Select } from "antd";
import type { SelectProps } from "antd";
import { METALS, PURITIES_BY_METAL, STONE_SHAPES, STONE_TYPES, metalFromValue, normaliseAttributeName } from "../../lib/jewellery/attributeOptions";

type Props = {
  /** The attribute this value belongs to, for example "metal" or "purity". */
  attributeName?: string;
  /** The metal chosen for the same product or variant, so Purity can offer that metal's grades. */
  metal?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
};

/**
 * Value box for an attribute. Metal, Purity, Stone Type and Stone Shape are pick-lists (no free typing). Carat and every other attribute are text boxes.
 * Drop it inside a Form.Item: it takes `value` and `onChange` from the form.
 */
export function AttributeValueInput({ attributeName, metal, value, onChange, placeholder, disabled }: Props) {
  const name = normaliseAttributeName(attributeName ?? "");

  if (name === "metal") {
    return (
      <Select
        allowClear
        disabled={disabled}
        value={value || undefined}
        placeholder={placeholder ?? "Choose a metal"}
        options={METALS.map((m) => ({ value: m, label: m }))}
        onChange={(next) => onChange?.(next ?? "")}
      />
    );
  }

  if (name === "purity") {
    const chosen = metalFromValue(metal);
    // With a metal known, offer just its grades; otherwise offer all of them, grouped by metal.
    const options: SelectProps["options"] = chosen
      ? PURITIES_BY_METAL[chosen]
      : METALS.map((m) => ({ label: m, options: PURITIES_BY_METAL[m].map((p) => ({ value: p.value, label: p.label })) }));
    return (
      <Select
        allowClear
        showSearch
        optionFilterProp="label"
        disabled={disabled}
        value={value || undefined}
        placeholder={placeholder ?? (chosen ? `Choose a ${chosen.toLowerCase()} purity` : "Choose a purity")}
        options={options}
        onChange={(next) => onChange?.(next ?? "")}
      />
    );
  }

  if (["stonetype", "stone", "gemstone", "diamondtype"].includes(name)) {
    return (
      <Select
        allowClear
        showSearch
        optionFilterProp="label"
        disabled={disabled}
        value={value || undefined}
        placeholder={placeholder ?? "Choose a stone type"}
        options={STONE_TYPES.map((stone) => ({ value: stone, label: stone }))}
        onChange={(next) => onChange?.(next ?? "")}
      />
    );
  }

  if (["stoneshape", "shape", "cut", "stonecut"].includes(name)) {
    return (
      <Select
        allowClear
        showSearch
        optionFilterProp="label"
        disabled={disabled}
        value={value || undefined}
        placeholder={placeholder ?? "Choose a shape"}
        options={STONE_SHAPES.map((shape) => ({ value: shape, label: shape }))}
        onChange={(next) => onChange?.(next ?? "")}
      />
    );
  }

  return <Input disabled={disabled} value={value} placeholder={placeholder} onChange={(event) => onChange?.(event.target.value)} />;
}
