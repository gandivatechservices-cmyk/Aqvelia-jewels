import type { ReactNode } from "react";
import { Card, Col, Row, Statistic, Typography } from "antd";

export type AdminStat = {
  key: string;
  title: string;
  value: string | number;
  icon: ReactNode;
  color: string;
  /** A small line under the number (e.g. where the figure comes from). */
  hint?: ReactNode;
  /** Shows this card alone as loading. */
  loading?: boolean;
};

/** Same row of white summary cards on every admin page. */
export function AdminStatCards({ items, loading = false }: { items: AdminStat[]; loading?: boolean }) {
  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
      {items.map((stat) => (
        // Cards share the row equally, however many there are.
        <Col key={stat.key} xs={12} lg={{ flex: "1 1 0" }}>
          <Card loading={loading || stat.loading} variant="borderless" style={{ borderRadius: 12, height: "100%" }}>
            <Statistic
              title={<span style={{ color: "#77716A" }}>{stat.title}</span>}
              value={stat.value}
              prefix={<span style={{ color: stat.color }}>{stat.icon}</span>}
              styles={{ content: { color: "#242321", fontSize: 22, fontWeight: 700 } }}
            />
            {stat.hint && (
              <Typography.Text type="secondary" style={{ fontSize: 12, display: "block", marginTop: 4 }}>
                {stat.hint}
              </Typography.Text>
            )}
          </Card>
        </Col>
      ))}
    </Row>
  );
}
