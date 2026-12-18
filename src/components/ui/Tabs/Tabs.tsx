import { useState, useRef, useEffect, useCallback, type KeyboardEvent } from "react";
import type { TabsProps } from "./types";
import styles from "./Tabs.module.css";

export function Tabs({
  items,
  defaultActiveKey,
  activeKey,
  onChange,
  className = "",
}: TabsProps) {
  const [internalKey, setInternalKey] = useState<string>(
    defaultActiveKey || items[0]?.key || ""
  );

  const currentKey = activeKey !== undefined ? activeKey : internalKey;
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const listRef = useRef<HTMLDivElement | null>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  // Show a fade on whichever side still has hidden tabs.
  const updateEdges = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft > 4,
      end: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateEdges, items.length]);

  // Keep the chosen tab visible (centered) when it changes.
  // Only the tab strip scrolls (never the page), and only when the chosen tab changes: pages often pass a new
  // `items` array on every render, and scrolling the page each time made it jump while the shopper did
  // something unrelated (like swiping the product images).
  useEffect(() => {
    const list = listRef.current;
    const tab = list?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!list || !tab) return;
    const listBox = list.getBoundingClientRect();
    const tabBox = tab.getBoundingClientRect();
    const left = list.scrollLeft + (tabBox.left - listBox.left) - (listBox.width - tabBox.width) / 2;
    list.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [currentKey]);

  const handleTabClick = (key: string, disabled?: boolean) => {
    if (disabled) return;
    if (activeKey === undefined) {
      setInternalKey(key);
    }
    onChange?.(key);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    const enabledIndices = items
      .map((item, idx) => (!item.disabled ? idx : -1))
      .filter((idx) => idx !== -1);

    const currentPos = enabledIndices.indexOf(currentIndex);
    let nextIndex = -1;

    switch (e.key) {
      case "ArrowRight":
        e.preventDefault();
        nextIndex = enabledIndices[(currentPos + 1) % enabledIndices.length];
        break;
      case "ArrowLeft":
        e.preventDefault();
        nextIndex = enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length];
        break;
      case "Home":
        e.preventDefault();
        nextIndex = enabledIndices[0];
        break;
      case "End":
        e.preventDefault();
        nextIndex = enabledIndices[enabledIndices.length - 1];
        break;
    }

    if (nextIndex !== -1 && tabRefs.current[nextIndex]) {
      tabRefs.current[nextIndex]?.focus();
      handleTabClick(items[nextIndex].key, items[nextIndex].disabled);
    }
  };

  const activeTab = items.find((item) => item.key === currentKey) || items[0];

  return (
    <div className={`${styles.tabsContainer} ${className}`}>
      <div className={`${styles.tabListWrap} ${edges.start ? styles.fadeStart : ""} ${edges.end ? styles.fadeEnd : ""}`}>
      <div ref={listRef} onScroll={updateEdges} role="tablist" className={styles.tabList} aria-orientation="horizontal">
        {items.map((item, index) => {
          const isActive = item.key === currentKey;
          return (
            <button
              key={item.key}
              ref={(el) => { tabRefs.current[index] = el; }}
              role="tab"
              id={`tab-${item.key}`}
              aria-controls={`tabpanel-${item.key}`}
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              disabled={item.disabled}
              onClick={() => handleTabClick(item.key, item.disabled)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`
                ${styles.tabButton}
                ${isActive ? styles.activeTab : ""}
                ${item.disabled ? styles.disabledTab : ""}
              `}
            >
              {item.label}
              {isActive && <span className={styles.activeIndicator} />}
            </button>
          );
        })}
      </div>
      </div>

      {activeTab && (
        <div
          role="tabpanel"
          id={`tabpanel-${activeTab.key}`}
          aria-labelledby={`tab-${activeTab.key}`}
          className={styles.tabPanel}
          tabIndex={0}
        >
          {activeTab.content}
        </div>
      )}
    </div>
  );
}
