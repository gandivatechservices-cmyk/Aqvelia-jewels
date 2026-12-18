import { Fragment, type ReactNode } from "react";
import styles from "./AdminList.module.css";

/**
 * Small replacement for antd's `List`, which antd has deprecated (it logs a warning in the console).
 * Same shape as before: <AdminList dataSource renderItem />, with AdminList.Item and AdminList.Item.Meta.
 */
type ListProps<T> = {
  dataSource?: T[];
  renderItem: (item: T, index: number) => ReactNode;
  size?: "small" | "default";
  emptyText?: ReactNode;
};

function AdminList<T>({ dataSource = [], renderItem, size = "default", emptyText = "No data" }: ListProps<T>) {
  if (!dataSource.length) return <div className={styles.empty}>{emptyText}</div>;
  return (
    <ul className={`${styles.list} ${size === "small" ? styles.small : ""}`}>
      {dataSource.map((item, index) => (
        <Fragment key={index}>{renderItem(item, index)}</Fragment>
      ))}
    </ul>
  );
}

function Item({ children, extra }: { children?: ReactNode; extra?: ReactNode }) {
  return (
    <li className={styles.item}>
      <div className={styles.main}>{children}</div>
      {extra != null && <div className={styles.extra}>{extra}</div>}
    </li>
  );
}

function Meta({ avatar, title, description }: { avatar?: ReactNode; title?: ReactNode; description?: ReactNode }) {
  return (
    <div className={styles.meta}>
      {avatar && <div className={styles.avatar}>{avatar}</div>}
      <div className={styles.metaText}>
        {title && <div className={styles.title}>{title}</div>}
        {description && <div className={styles.description}>{description}</div>}
      </div>
    </div>
  );
}

Item.Meta = Meta;
AdminList.Item = Item;

export { AdminList };
