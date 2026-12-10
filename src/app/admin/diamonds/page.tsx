"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  App,
  AutoComplete,
  Button,
  Card,
  Col,
  Flex,
  Form,
  Image,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Popover,
  Row,
  Segmented,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
} from "antd";
import type { FormInstance } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  CheckCircleOutlined,
  DeleteOutlined,
  DisconnectOutlined,
  EditOutlined,
  MinusCircleOutlined,
  PlusOutlined,
  SketchOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { AdminLayout, ImageUploadList } from "components";
import { ProtectedRoute } from "guards";
import { ADMIN_TABLE_PROPS, AdminPageHeader, AdminSearchBar, AdminStatCards } from "components/admin";
import { useAdminSearchIntent } from "hooks";
import {
  catalogService,
  diamondsService,
  DIAMOND_ORIGIN_LABELS,
  diamondQuantity,
  diamondSpecLine,
  diamondTotalCarat,
  type Diamond,
  type DiamondOrigin,
  type DiamondPayload,
  type Domain,
  type Product,
  type Variant,
} from "utility/services";
import styles from "./diamonds.module.css";

// Common values offered as suggestions; any other value can still be typed in.
const SHAPES = ["Round", "Oval", "Princess", "Cushion", "Emerald", "Pear", "Marquise", "Radiant", "Asscher", "Heart"];
const COLOR_GRADES = ["D", "E", "F", "G", "H", "I", "J", "K", "L", "M"];
const CLARITY_GRADES = ["FL", "IF", "VVS1", "VVS2", "VS1", "VS2", "SI1", "SI2", "I1", "I2", "I3"];
const FINISH_GRADES = ["Excellent", "Very Good", "Good", "Fair", "Poor"];
const FLUORESCENCE_GRADES = ["None", "Faint", "Medium", "Strong", "Very Strong"];
const CERTIFICATE_LABS = ["GIA", "IGI", "SGL", "HRD", "GCAL", "AGS"];
const ORIGIN_OPTIONS = (Object.keys(DIAMOND_ORIGIN_LABELS) as DiamondOrigin[]).map((value) => ({
  value,
  label: DIAMOND_ORIGIN_LABELS[value],
}));
const MAX_PHOTOS = 8;

/** Text details: sent as null when left empty, so clearing a field on edit really clears it. */
const TEXT_FIELDS = [
  "description",
  "shape",
  "color",
  "clarity",
  "cut",
  "polish",
  "symmetry",
  "fluorescence",
  "measurements",
  "certificateLab",
  "certificateNumber",
  "certificateUrl",
] as const;
type TextField = (typeof TEXT_FIELDS)[number];

type LinkRow = { productId?: string; variantIds?: string[] };

type FormValues = {
  domainId: string;
  name: string;
  images: string[];
  quantity: number;
  caratWeight?: number | null;
  origin?: DiamondOrigin;
  isActive: boolean;
  links: LinkRow[];
} & Partial<Record<TextField, string>>;

type View = "all" | "active" | "inactive" | "deleted";

const lowerIncludes = (input: string, option?: { value?: unknown }) =>
  String(option?.value ?? "").toLowerCase().includes(input.toLowerCase());

/** Free-text field with suggestions (grades, shapes, labs). */
function SuggestInput({ options, ...props }: { options: string[]; value?: string; onChange?: (value: string) => void; placeholder?: string }) {
  return (
    <AutoComplete
      {...props}
      allowClear
      options={options.map((value) => ({ value }))}
      showSearch={{ filterOption: (input, option) => lowerIncludes(input, option) }}
    />
  );
}

function variantLabel(variant: Variant): string {
  const attributes = Object.values(variant.attributes || {}).filter(Boolean).join(" / ");
  return [variant.name?.trim() || attributes || "Variant", variant.sku].filter(Boolean).join(" · ");
}

/**
 * Form values for editing. Links to products or variants that no longer exist are left out;
 * a row whose chosen variants are all gone is dropped rather than widened to "all variants".
 */
function diamondToFormValues(diamond: Diamond, productsById: Map<string, Product>): FormValues {
  const links: LinkRow[] = [];
  for (const link of diamond.links || []) {
    const product = productsById.get(link.productId);
    if (!product) continue;
    const knownVariantIds = new Set(product.variants.map((variant) => variant._id));
    const variantIds = (link.variantIds || []).filter((id) => knownVariantIds.has(id));
    if ((link.variantIds || []).length > 0 && variantIds.length === 0) continue;
    links.push({ productId: link.productId, variantIds });
  }

  const text = Object.fromEntries(TEXT_FIELDS.map((key) => [key, diamond[key]])) as Partial<Record<TextField, string>>;
  return {
    ...text,
    domainId: diamond.domainId,
    name: diamond.name,
    images: diamond.images || [],
    quantity: diamondQuantity(diamond),
    caratWeight: diamond.caratWeight,
    origin: diamond.origin,
    isActive: diamond.isActive,
    links,
  };
}

function formValuesToPayload(values: FormValues): DiamondPayload {
  const text = Object.fromEntries(TEXT_FIELDS.map((key) => [key, values[key]?.trim() || null])) as Partial<Record<TextField, string | null>>;
  return {
    ...text,
    domainId: values.domainId,
    name: values.name.trim(),
    images: values.images || [],
    quantity: values.quantity || 1,
    caratWeight: values.caratWeight ?? null,
    origin: values.origin ?? null,
    isActive: values.isActive,
    links: (values.links || [])
      .filter((link): link is LinkRow & { productId: string } => Boolean(link.productId))
      .map((link) => ({ productId: link.productId, variantIds: link.variantIds || [] })),
  };
}

/** One "product + which variants" row in the form. */
function ProductLinkRow({
  form,
  name,
  products,
  takenProductIds,
  onRemove,
}: {
  form: FormInstance<FormValues>;
  name: number;
  products: Product[];
  takenProductIds: Set<string>;
  onRemove: () => void;
}) {
  const productId = Form.useWatch(["links", name, "productId"], form) as string | undefined;
  const product = products.find((candidate) => candidate._id === productId);

  return (
    <div className={styles.linkRow}>
      <Form.Item name={[name, "productId"]} rules={[{ required: true, message: "Pick a product" }]} className={styles.linkProduct}>
        <Select
          showSearch
          optionFilterProp="label"
          placeholder="Product"
          options={products.map((candidate) => ({
            value: candidate._id,
            label: candidate.isActive ? candidate.name : `${candidate.name} (inactive)`,
            disabled: candidate._id !== productId && takenProductIds.has(candidate._id),
          }))}
          onChange={() => form.setFieldValue(["links", name, "variantIds"], [])}
        />
      </Form.Item>
      <Form.Item name={[name, "variantIds"]} className={styles.linkVariants}>
        <Select
          mode="multiple"
          allowClear
          optionFilterProp="label"
          disabled={!product}
          placeholder={product ? "All variants" : "Pick a product first"}
          options={(product?.variants || [])
            .filter((variant) => variant._id)
            .map((variant) => ({ value: variant._id as string, label: variantLabel(variant) }))}
        />
      </Form.Item>
      <Button type="text" danger className={styles.linkRemove} icon={<MinusCircleOutlined />} onClick={onRemove} aria-label="Remove this product" />
    </div>
  );
}

export default function DiamondsPage() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [diamonds, setDiamonds] = useState<Diamond[]>([]);
  const [deletedDiamonds, setDeletedDiamonds] = useState<Diamond[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Diamond | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  // Blocks a second submit in the same instant, before `saving` has re-rendered
  const savingRef = useRef(false);
  const [form] = Form.useForm<FormValues>();
  const { notification, modal } = App.useApp();

  const [filterDomainId, setFilterDomainId] = useState<string>("all");
  const [view, setView] = useState<View>("all");
  const [search, setSearch] = useState("");
  useAdminSearchIntent(({ q }) => {
    setSearch(q);
    setView("all");
  });

  const formDomainId = Form.useWatch("domainId", form);
  const formLinks = Form.useWatch("links", form) as LinkRow[] | undefined;
  const formQuantity = Form.useWatch("quantity", form) as number | undefined;
  const formCarat = Form.useWatch("caratWeight", form) as number | null | undefined;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const domainFilter = filterDomainId !== "all" ? filterDomainId : undefined;
      const [domainList, productList, live, deleted] = await Promise.all([
        catalogService.listDomains(),
        catalogService.listAllAdminProducts(),
        diamondsService.listAdmin(domainFilter),
        diamondsService.listAdmin(domainFilter, true),
      ]);
      setDomains(domainList);
      setProducts(productList);
      setDiamonds(live);
      setDeletedDiamonds(deleted);
    } catch (error) {
      notification.error({
        title: "Unable to load diamonds",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }, [filterDomainId, notification]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const productsById = useMemo(() => new Map(products.map((product) => [product._id, product])), [products]);
  const domainNames = useMemo(() => new Map(domains.map((domain) => [domain._id, domain.name])), [domains]);
  const domainProducts = useMemo(() => products.filter((product) => product.domainId === formDomainId), [products, formDomainId]);
  const takenProductIds = useMemo(
    () => new Set((formLinks || []).map((link) => link?.productId).filter((id): id is string => Boolean(id))),
    [formLinks]
  );

  /** Links whose product still exists, so the table counts what the storefront can actually show. */
  const liveLinks = useCallback((diamond: Diamond) => (diamond.links || []).filter((link) => productsById.has(link.productId)), [productsById]);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      domainId: filterDomainId !== "all" ? filterDomainId : domains.length === 1 ? domains[0]._id : undefined,
      images: [],
      quantity: 1,
      isActive: true,
      links: [],
    });
    setModalOpen(true);
  };

  const openEdit = (diamond: Diamond) => {
    setEditing(diamond);
    form.resetFields();
    form.setFieldsValue(diamondToFormValues(diamond, productsById));
    setModalOpen(true);
  };

  const handleDomainChange = () => {
    // Products belong to one domain, so links picked for the old one no longer fit.
    if ((form.getFieldValue("links") || []).length > 0) {
      form.setFieldValue("links", []);
      notification.info({ title: "Linked products cleared", description: "Products belong to one store domain, so pick them again." });
    }
  };

  const handleSubmit = async () => {
    if (savingRef.current) return;
    let values: FormValues;
    try {
      values = await form.validateFields();
    } catch {
      return; // errors are shown next to the fields
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const payload = formValuesToPayload(values);
      if (editing) {
        await diamondsService.update(editing._id, payload);
        notification.success({ title: "Diamond updated" });
      } else {
        await diamondsService.create(payload);
        notification.success({ title: "Diamond added" });
      }
      setModalOpen(false);
      void load();
    } catch (error) {
      notification.error({ title: "Save failed", description: error instanceof Error ? error.message : "Please check the form and try again." });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleToggleActive = async (diamond: Diamond) => {
    try {
      await diamondsService.update(diamond._id, { isActive: !diamond.isActive });
      notification.success({ title: diamond.isActive ? "Diamond hidden from the store" : "Diamond shown on the store" });
      void load();
    } catch (error) {
      notification.error({ title: "Unable to update diamond", description: error instanceof Error ? error.message : "Please try again." });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await diamondsService.remove(id);
      notification.success({ title: "Diamond deleted" });
      void load();
    } catch (error) {
      notification.error({ title: "Delete failed", description: error instanceof Error ? error.message : "Please try again." });
    }
  };

  const closeModal = () => {
    if (!form.isFieldsTouched()) {
      setModalOpen(false);
      return;
    }
    modal.confirm({
      title: "Discard your changes?",
      okText: "Discard",
      okType: "danger",
      cancelText: "Keep editing",
      onOk: () => setModalOpen(false),
    });
  };

  const activeCount = diamonds.filter((diamond) => diamond.isActive).length;
  const unlinkedCount = diamonds.filter((diamond) => liveLinks(diamond).length === 0).length;

  const searchTokens = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visibleDiamonds = (view === "deleted" ? deletedDiamonds : diamonds).filter((diamond) => {
    if (view === "active" && !diamond.isActive) return false;
    if (view === "inactive" && diamond.isActive) return false;
    const linkedNames = liveLinks(diamond).map((link) => productsById.get(link.productId)?.name);
    const haystack = [diamond.name, diamond.shape, diamond.color, diamond.clarity, diamond.certificateLab, diamond.certificateNumber, ...linkedNames]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return searchTokens.every((token) => haystack.includes(token));
  });

  const renderLinks = (diamond: Diamond) => {
    const links = liveLinks(diamond);
    if (links.length === 0) {
      return (
        <Typography.Text type="secondary">
          <DisconnectOutlined /> Not linked
        </Typography.Text>
      );
    }
    const content = (
      <ul className={styles.linkList}>
        {links.map((link) => {
          const product = productsById.get(link.productId)!;
          const variantCount = link.variantIds.length;
          return (
            <li key={link.productId}>
              <Link href={`/admin/products/${link.productId}`}>{product.name}</Link>
              <span className={styles.subText}>{variantCount === 0 ? "All variants" : `${variantCount} variant${variantCount > 1 ? "s" : ""}`}</span>
            </li>
          );
        })}
      </ul>
    );
    return (
      <Popover content={content} title="Set in">
        <Button type="link" size="small" style={{ padding: 0 }}>
          {links.length} product{links.length > 1 ? "s" : ""}
        </Button>
      </Popover>
    );
  };

  const columns: ColumnsType<Diamond> = [
    {
      title: "Photo",
      key: "photo",
      width: 64,
      render: (_, diamond) =>
        diamond.images?.[0] ? (
          <Image src={diamond.images[0]} alt={diamond.name} width={44} height={44} className={styles.thumb} />
        ) : (
          <span className={styles.thumbEmpty}>
            <SketchOutlined />
          </span>
        ),
    },
    {
      title: "Diamond",
      key: "name",
      render: (_, diamond) => (
        <div>
          <Typography.Text strong>{diamond.name}</Typography.Text>
          <span className={styles.subText}>{diamondSpecLine(diamond) || "No grading details yet"}</span>
        </div>
      ),
    },
    {
      title: "Qty",
      key: "quantity",
      width: 90,
      render: (_, diamond) => {
        const total = diamondTotalCarat(diamond);
        const quantity = diamondQuantity(diamond);
        return (
          <div>
            <Typography.Text>{quantity}</Typography.Text>
            {quantity > 1 && total !== undefined && <span className={styles.subText}>{total} ct total</span>}
          </div>
        );
      },
    },
    {
      title: "Type",
      key: "origin",
      render: (_, diamond) => (diamond.origin ? <Tag color={diamond.origin === "natural" ? "gold" : "blue"}>{DIAMOND_ORIGIN_LABELS[diamond.origin]}</Tag> : "—"),
    },
    {
      title: "Certificate",
      key: "certificate",
      render: (_, diamond) => {
        const label = [diamond.certificateLab, diamond.certificateNumber].filter(Boolean).join(" ");
        if (!label) return "—";
        return diamond.certificateUrl ? (
          <a href={diamond.certificateUrl} target="_blank" rel="noopener noreferrer">
            {label}
          </a>
        ) : (
          label
        );
      },
    },
    { title: "Set in", key: "links", render: (_, diamond) => renderLinks(diamond) },
    ...(filterDomainId === "all" && domains.length > 1
      ? [{ title: "Domain", key: "domain", render: (_: unknown, diamond: Diamond) => domainNames.get(diamond.domainId) || "—" }]
      : []),
    ...(view === "deleted"
      ? []
      : ([
          {
            title: "On",
            key: "toggle",
            align: "center",
            width: 70,
            render: (_, diamond) => (
              <Switch size="small" checked={diamond.isActive} onChange={() => void handleToggleActive(diamond)} aria-label={`Show ${diamond.name} on the store`} />
            ),
          },
          {
            title: "Actions",
            key: "actions",
            render: (_, diamond) => (
              <Space>
                <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(diamond)} aria-label={`Edit ${diamond.name}`} />
                <Popconfirm
                  title="Delete this diamond?"
                  description="It will be removed from every product page."
                  okText="Delete"
                  okType="danger"
                  onConfirm={() => handleDelete(diamond._id)}
                >
                  <Button size="small" danger icon={<DeleteOutlined />} aria-label={`Delete ${diamond.name}`} />
                </Popconfirm>
              </Space>
            ),
          },
        ] as ColumnsType<Diamond>)),
  ];

  const totalCarat = diamondTotalCarat({ quantity: formQuantity, caratWeight: formCarat ?? undefined });

  return (
    <ProtectedRoute allowedRoles={["admin", "superadmin"]}>
      <AdminLayout>
        <AdminPageHeader
          title="Diamonds"
          subtitle="Add diamonds with photos and grading details, and link them to the products and variants they are set in."
          actions={
            <Button type="primary" size="large" icon={<PlusOutlined />} onClick={openCreate} disabled={loading}>
              New Diamond
            </Button>
          }
        />
        <AdminStatCards
          loading={loading}
          items={[
            { key: "all", title: "Total diamonds", value: diamonds.length, icon: <SketchOutlined />, color: "#8E662F" },
            { key: "active", title: "On the store", value: activeCount, icon: <CheckCircleOutlined />, color: "#1f3f55" },
            { key: "inactive", title: "Hidden", value: diamonds.length - activeCount, icon: <StopOutlined />, color: "#6b5a3a" },
            { key: "unlinked", title: "Not linked yet", value: unlinkedCount, icon: <DisconnectOutlined />, color: "#9a3b2e" },
          ]}
        />

        <Card variant="borderless" style={{ borderRadius: 12 }}>
          <Flex vertical gap={12} style={{ marginBottom: 16 }}>
            <AdminSearchBar value={search} onChange={setSearch} placeholder="Search by name, grade, certificate or linked product..." />
            <Flex justify="space-between" align="center" wrap gap={12}>
              <Space>
                <Typography.Text strong style={{ fontSize: 15 }}>
                  Store Domain:
                </Typography.Text>
                <Select
                  size="large"
                  value={filterDomainId}
                  onChange={setFilterDomainId}
                  style={{ minWidth: 260 }}
                  options={[{ label: "All Store Domains", value: "all" }, ...domains.map((domain) => ({ label: domain.name, value: domain._id }))]}
                />
              </Space>
              <Segmented
                size="large"
                value={view}
                onChange={(value) => setView(value as View)}
                options={[
                  { value: "all", label: `All (${diamonds.length})` },
                  { value: "active", label: `On store (${activeCount})` },
                  { value: "inactive", label: `Hidden (${diamonds.length - activeCount})` },
                  { value: "deleted", label: `Deleted (${deletedDiamonds.length})` },
                ]}
              />
            </Flex>
          </Flex>
          <Table rowKey="_id" {...ADMIN_TABLE_PROPS} columns={columns} dataSource={visibleDiamonds} loading={loading} />
        </Card>

        <Modal
          title={editing ? "Edit diamond" : "New diamond"}
          open={modalOpen}
          onCancel={closeModal}
          onOk={handleSubmit}
          okText={editing ? "Save changes" : "Add diamond"}
          confirmLoading={saving}
          okButtonProps={{ disabled: uploading }}
          width={880}
          destroyOnHidden
          maskClosable={false}
        >
          <Form form={form} layout="vertical">
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item name="name" label="Name" rules={[{ required: true, whitespace: true, message: "Enter a name" }]}>
                  <Input placeholder="e.g. 1.02 ct Round Brilliant" maxLength={120} />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name="domainId"
                  label="Store domain"
                  rules={[{ required: true, message: "Select a domain" }]}
                  extra={editing ? "A diamond stays in the domain it was created in." : undefined}
                >
                  <Select
                    placeholder="Select domain"
                    disabled={Boolean(editing)}
                    options={domains.map((domain) => ({ label: domain.name, value: domain._id }))}
                    onChange={handleDomainChange}
                  />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="description" label="Description">
              <Input.TextArea rows={2} placeholder="Anything shoppers should know about this stone" maxLength={2000} />
            </Form.Item>
            <Form.Item name="images" label="Photos" extra={`Up to ${MAX_PHOTOS} pictures, 5MB each. The first one is the main photo.`}>
              <ImageUploadList maxCount={MAX_PHOTOS} onUploadingChange={setUploading} />
            </Form.Item>

            <Typography.Title level={5} className={styles.sectionTitle}>
              Stone details
            </Typography.Title>
            <Row gutter={16}>
              <Col xs={12} md={6}>
                <Form.Item
                  name="quantity"
                  label="Quantity (stones)"
                  tooltip="How many identical stones have exactly these details, e.g. 12 side stones."
                  rules={[{ required: true, message: "Enter how many" }]}
                >
                  <InputNumber min={1} precision={0} style={{ width: "100%" }} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="caratWeight" label="Carat (each stone)">
                  <InputNumber min={0} step={0.01} precision={3} suffix="ct" style={{ width: "100%" }} placeholder="e.g. 0.50" />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="shape" label="Shape">
                  <SuggestInput options={SHAPES} placeholder="e.g. Round" />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="origin" label="Type">
                  <Select allowClear placeholder="Natural or lab-grown" options={ORIGIN_OPTIONS} />
                </Form.Item>
              </Col>
            </Row>
            {(formQuantity || 1) > 1 && totalCarat !== undefined && (
              <Typography.Text type="secondary" className={styles.totalWeight}>
                Total weight: {formQuantity} × {formCarat} ct = {totalCarat} ct
              </Typography.Text>
            )}
            <Row gutter={16}>
              <Col xs={12} md={6}>
                <Form.Item name="color" label="Colour">
                  <SuggestInput options={COLOR_GRADES} placeholder="e.g. G" />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="clarity" label="Clarity">
                  <SuggestInput options={CLARITY_GRADES} placeholder="e.g. VS1" />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="cut" label="Cut">
                  <SuggestInput options={FINISH_GRADES} placeholder="e.g. Excellent" />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="polish" label="Polish">
                  <SuggestInput options={FINISH_GRADES} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="symmetry" label="Symmetry">
                  <SuggestInput options={FINISH_GRADES} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="fluorescence" label="Fluorescence">
                  <SuggestInput options={FLUORESCENCE_GRADES} />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="measurements" label="Measurements">
                  <Input placeholder="e.g. 6.45 x 6.48 x 3.98 mm" maxLength={80} />
                </Form.Item>
              </Col>
            </Row>

            <Typography.Title level={5} className={styles.sectionTitle}>
              Certificate
            </Typography.Title>
            <Row gutter={16}>
              <Col xs={12} md={6}>
                <Form.Item name="certificateLab" label="Lab">
                  <SuggestInput options={CERTIFICATE_LABS} placeholder="e.g. IGI" />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="certificateNumber" label="Report number">
                  <Input maxLength={60} />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="certificateUrl" label="Report link" rules={[{ type: "url", message: "Enter a full link starting with https://" }]}>
                  <Input placeholder="https://..." />
                </Form.Item>
              </Col>
            </Row>

            <Typography.Title level={5} className={styles.sectionTitle}>
              Set in these products
            </Typography.Title>
            <Typography.Paragraph type="secondary" className={styles.sectionHint}>
              Pick each product this diamond is set in. Leave the variants empty to show it on every variant, or pick only the variants that use it.
            </Typography.Paragraph>
            <Form.List name="links">
              {(fields, { add, remove }) => (
                <>
                  {fields.map((field) => (
                    <ProductLinkRow
                      key={field.key}
                      form={form}
                      name={field.name}
                      products={domainProducts}
                      takenProductIds={takenProductIds}
                      onRemove={() => remove(field.name)}
                    />
                  ))}
                  <Button
                    type="dashed"
                    block
                    icon={<PlusOutlined />}
                    onClick={() => add({ variantIds: [] })}
                    disabled={!formDomainId}
                    style={{ marginBottom: 16 }}
                  >
                    {formDomainId ? "Link a product" : "Select a store domain first"}
                  </Button>
                </>
              )}
            </Form.List>

            <Form.Item name="isActive" label="Show on the store" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Form>
        </Modal>
      </AdminLayout>
    </ProtectedRoute>
  );
}
