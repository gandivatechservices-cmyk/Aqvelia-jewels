import { Button } from "components/ui/Button";
import { stoneTabTitle, type StoneTab } from "./useDiamondShopData";
import styles from "./DiamondSections.module.css";

/** "Lab-grown Diamond" / "Natural Diamond" switch shared by both diamond sections (uses the common Button). */
export function StoneTypeTabs({ tabs, value, onChange, label }: { tabs: StoneTab[]; value: string; onChange: (value: string) => void; label: string }) {
  if (tabs.length < 2) return null;
  return (
    <div className={styles.tabs} role="tablist" aria-label={label}>
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <Button
            key={tab.value}
            role="tab"
            aria-selected={active}
            variant={active ? "primary" : "outline"}
            fullWidth
            onClick={() => onChange(tab.value)}
          >
            {stoneTabTitle(tab.label)}
          </Button>
        );
      })}
    </div>
  );
}
