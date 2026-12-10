"use client";

import { Button, Tag } from "antd";
import styles from "./settings.module.css";

type SaveBarProps = {
  dirty: boolean;
  saving: boolean;
  /** Extra reason to block saving, e.g. an image is still uploading. */
  blocked?: boolean;
  onReset: () => void;
};

/** Sticks to the bottom of the screen so Save is always reachable on a long form. */
export function SaveBar({ dirty, saving, blocked = false, onReset }: SaveBarProps) {
  return (
    <div className={styles.saveBar}>
      <span className={styles.saveStatus}>
        {dirty ? <Tag color="warning">Unsaved changes</Tag> : <Tag>All changes saved</Tag>}
      </span>
      <Button onClick={onReset} disabled={saving || !dirty}>Discard changes</Button>
      <Button type="primary" htmlType="submit" loading={saving} disabled={!dirty || blocked}>Save changes</Button>
    </div>
  );
}
