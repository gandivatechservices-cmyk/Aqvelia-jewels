export type SelectOption<T = string> = {
  value: T;
  label: string;
  disabled?: boolean;
  hint?: string;
  /** Small picture shown beside the label, in the list and in the closed button */
  imageUrl?: string;
  /** Shorter text shown in the closed button (the full label still shows in the list) */
  shortLabel?: string;
  /** Heading to show above this option; keep options of one group next to each other */
  group?: string;
};

export type SelectProps<T = string> = {
  options: SelectOption<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  helperText?: string;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  searchable?: boolean;
  fullWidth?: boolean;
  /** "pill" is a rounded, compact button for toolbars and headers */
  variant?: "default" | "pill";
  /** Which edge of the button the list lines up with */
  menuAlign?: "left" | "right";
  /** Open the list above the button (for selects near the bottom of the screen) */
  menuPlacement?: "bottom" | "top";
  /** Minimum width of the list, e.g. 220 or "16rem" */
  menuMinWidth?: number | string;
  /** Accessible name when there is no visible label */
  ariaLabel?: string;
  className?: string;
  id?: string;
};
