"use client";

import { useState } from "react";
import { Select } from "components/ui/Select";
import type { SizeGuide } from "constants/sizeGuides";
import { SizeHelpModal } from "../SizeHelpModal/SizeHelpModal";
import styles from "./SizeSelector.module.css";

export type SizeOption = {
  value: string;
  label: string;
  disabled?: boolean;
  /** In stock, but not with the other current choices. */
  unavailable?: boolean;
};

export type SizeSelectorProps = {
  guide: SizeGuide;
  options: SizeOption[];
  /** Currently selected value, "" when nothing is selected. */
  value: string;
  onChange: (value: string) => void;
};

/** Size / length dropdown with a help link that opens the guide's help modal (ring size, necklace length...). */
export function SizeSelector({ guide, options, value, onChange }: SizeSelectorProps) {
  const { title, placeholder, helpLink, outOfStock } = guide.selector;
  const [helpOpen, setHelpOpen] = useState(false);
  const hasValue = options.some((o) => o.value === value);

  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        <label htmlFor={`size-select-${guide.id}`} className={styles.title}>
          {title}
        </label>
        <button type="button" className={styles.helpLink} onClick={() => setHelpOpen(true)}>
          {helpLink}
        </button>
      </div>

      <Select
        id={`size-select-${guide.id}`}
        value={hasValue ? value : ""}
        placeholder={placeholder}
        onChange={onChange}
        options={options.map((o) => ({
          value: o.value,
          label: o.label,
          disabled: o.disabled,
          hint: o.disabled ? outOfStock : undefined,
        }))}
      />

      <SizeHelpModal isOpen={helpOpen} onClose={() => setHelpOpen(false)} guide={guide} />
    </div>
  );
}
