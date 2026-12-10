"use client";

import { Breadcrumb, Tabs, Typography } from "antd";
import { AdminLayout } from "components";
import { ProtectedRoute } from "guards";
import { DeliverySettingsTab } from "./DeliverySettingsTab";
import { GeneralSettingsTab } from "./GeneralSettingsTab";
import { HeaderSettingsTab } from "./HeaderSettingsTab";
import styles from "./settings.module.css";

const tabs = [
  { key: "general", label: "General", children: <GeneralSettingsTab /> },
  { key: "delivery", label: "Delivery", children: <DeliverySettingsTab /> },
  { key: "header", label: "Storefront header", children: <HeaderSettingsTab /> },
];

export default function StoreSettingsPage() {
  return <ProtectedRoute allowedRoles={["admin", "superadmin"]}><AdminLayout>
    <div className={styles.page}>
      <Breadcrumb items={[{ title: "Shopper" }, { title: "Settings" }]} />
      <div className={styles.heading}>
        <Typography.Text className={styles.kicker}>Store</Typography.Text>
        <Typography.Title level={2} className={styles.title}>Store settings</Typography.Title>
        <Typography.Paragraph type="secondary" className={styles.subtitle}>
          Manage how your store charges, delivers and looks. Each tab saves on its own.
        </Typography.Paragraph>
      </div>
      <Tabs items={tabs} size="large" className={styles.tabs} />
    </div>
  </AdminLayout></ProtectedRoute>;
}
