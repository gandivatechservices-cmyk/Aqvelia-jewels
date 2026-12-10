"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, App, AutoComplete, Button, Card, Flex, Form, Image, Input, InputNumber, Modal, Popconfirm, Space, Switch, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { AdminLayout, ImageUploadList } from "components";
import { DiamondShapeIcon } from "components/diamonds";
import { ProtectedRoute } from "guards";
import { ADMIN_TABLE_PROPS, AdminPageHeader } from "components/admin";
import { catalogService, diamondShapeKey, diamondShapesService, type DiamondShape } from "utility/services";
import { buildAttrOptionsFromCounts, type AttrOption } from "utility/productAttributeFilters";

type FormValues = {
  name: string;
  /** The upload list works with an array; a shape has at most one photo. */
  photo: string[];
  description?: string;
  sortOrder: number;
  isActive: boolean;
};

/** Every shape record, and the shapes products use (with how many products use each). */
async function fetchPageData() {
  const [list, counts] = await Promise.all([diamondShapesService.list(), catalogService.getAttributeCounts().catch(() => null)]);
  return { list, productShapeOptions: counts ? buildAttrOptionsFromCounts(counts, "shape") : [] };
}

const errorText = (error: unknown) => (error instanceof Error ? error.message : "Please try again.");

export default function DiamondShapesPage() {
  const [shapes, setShapes] = useState<DiamondShape[]>([]);
  const [productShapes, setProductShapes] = useState<AttrOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DiamondShape | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const savingRef = useRef(false);
  const [form] = Form.useForm<FormValues>();
  const { notification, modal } = App.useApp();

  // The page starts in its loading state; later reloads (after a save) refresh the table quietly.
  const load = useCallback(
    () =>
      fetchPageData()
        .then(({ list, productShapeOptions }) => {
          setShapes(list);
          setProductShapes(productShapeOptions);
        })
        .catch((error: unknown) => notification.error({ title: "Could not load shapes", description: errorText(error) }))
        .finally(() => setLoading(false)),
    [notification]
  );

  useEffect(() => {
    void load();
  }, [load]);

  // How many products use each shape, by key, and the shapes products use that have no record yet.
  const productCountByKey = useMemo(() => {
    const map = new Map<string, number>();
    productShapes.forEach((option) => {
      const key = diamondShapeKey(option.value);
      map.set(key, (map.get(key) ?? 0) + option.count);
    });
    return map;
  }, [productShapes]);
  const missingShapes = useMemo(() => {
    const known = new Set(shapes.map((shape) => shape.key));
    return productShapes.filter((option) => !known.has(diamondShapeKey(option.value)));
  }, [productShapes, shapes]);

  const nextSortOrder = shapes.reduce((max, shape) => Math.max(max, shape.sortOrder), 0) + 10;

  const openCreate = (name = "") => {
    setEditing(null);
    form.setFieldsValue({ name, photo: [], description: "", sortOrder: nextSortOrder, isActive: true });
    setModalOpen(true);
  };

  const openEdit = (shape: DiamondShape) => {
    setEditing(shape);
    form.setFieldsValue({
      name: shape.name,
      photo: shape.imageUrl ? [shape.imageUrl] : [],
      description: shape.description ?? "",
      sortOrder: shape.sortOrder,
      isActive: shape.isActive,
    });
    setModalOpen(true);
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

  const handleSubmit = async () => {
    if (savingRef.current) return;
    const values = await form.validateFields().catch(() => null);
    if (!values) return;
    savingRef.current = true;
    setSaving(true);
    const payload = {
      name: values.name.trim(),
      imageUrl: values.photo?.[0] ?? null,
      description: values.description?.trim() || null,
      sortOrder: values.sortOrder,
      isActive: values.isActive,
    };
    try {
      if (editing) await diamondShapesService.update(editing._id, payload);
      else await diamondShapesService.create(payload);
      notification.success({ title: editing ? "Shape saved" : "Shape added" });
      setModalOpen(false);
      void load();
    } catch (error) {
      notification.error({ title: "Save failed", description: errorText(error) });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleToggle = async (shape: DiamondShape) => {
    try {
      await diamondShapesService.update(shape._id, { isActive: !shape.isActive });
      setShapes((list) => list.map((item) => (item._id === shape._id ? { ...item, isActive: !shape.isActive } : item)));
    } catch (error) {
      notification.error({ title: "Update failed", description: errorText(error) });
    }
  };

  const handleDelete = async (shape: DiamondShape) => {
    try {
      await diamondShapesService.remove(shape._id);
      notification.success({ title: "Shape deleted" });
      void load();
    } catch (error) {
      notification.error({ title: "Delete failed", description: errorText(error) });
    }
  };

  const columns: ColumnsType<DiamondShape> = [
    {
      title: "Photo",
      key: "photo",
      width: 84,
      render: (_, shape) =>
        shape.imageUrl ? (
          <Image src={shape.imageUrl} alt={shape.name} width={56} height={56} style={{ objectFit: "contain" }} />
        ) : (
          <span title="No photo yet: the drawing is shown">
            <DiamondShapeIcon shape={shape.name} size={40} />
          </span>
        ),
    },
    {
      title: "Shape",
      key: "name",
      render: (_, shape) => {
        const products = productCountByKey.get(shape.key) ?? 0;
        return (
          <Flex vertical gap={2} align="flex-start">
            <Typography.Text strong>{shape.name}</Typography.Text>
            {products > 0 ? (
              <Typography.Text type="secondary">{`On ${products} product${products === 1 ? "" : "s"}`}</Typography.Text>
            ) : (
              <Tag>Not on any product yet</Tag>
            )}
          </Flex>
        );
      },
    },
    {
      title: "Description",
      dataIndex: "description",
      ellipsis: true,
      render: (description?: string) => description || <Typography.Text type="secondary">None</Typography.Text>,
    },
    { title: "Order", dataIndex: "sortOrder", width: 80 },
    {
      title: "On store",
      key: "isActive",
      width: 90,
      render: (_, shape) => (
        <Switch size="small" checked={shape.isActive} onChange={() => void handleToggle(shape)} aria-label={`Show ${shape.name} on the store`} />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 110,
      render: (_, shape) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(shape)} aria-label={`Edit ${shape.name}`} />
          <Popconfirm
            title="Delete this shape?"
            description="Products keep the shape; the store shows its drawing and a standard description instead."
            okText="Delete"
            okType="danger"
            onConfirm={() => handleDelete(shape)}
          >
            <Button size="small" danger icon={<DeleteOutlined />} aria-label={`Delete ${shape.name}`} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <ProtectedRoute allowedRoles={["admin", "superadmin"]}>
      <AdminLayout>
        <AdminPageHeader
          title="Diamond Shapes"
          subtitle={'Photos and descriptions for the "Shop Diamonds by Shape" section on the home page. A shape appears there once a product uses it.'}
          actions={
            <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => openCreate()} disabled={loading}>
              New Shape
            </Button>
          }
        />

        {missingShapes.length > 0 && (
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            title="Your products use shapes that have no photo or description yet"
            description={
              <Space wrap>
                {missingShapes.map((option) => (
                  <Button key={option.value} size="small" icon={<PlusOutlined />} onClick={() => openCreate(option.label)}>
                    {option.label}
                  </Button>
                ))}
              </Space>
            }
          />
        )}

        <Card variant="borderless" style={{ borderRadius: 12 }}>
          <Table rowKey="_id" {...ADMIN_TABLE_PROPS} columns={columns} dataSource={shapes} loading={loading} />
        </Card>

        <Modal
          title={editing ? "Edit shape" : "New shape"}
          open={modalOpen}
          onCancel={closeModal}
          onOk={handleSubmit}
          okText={editing ? "Save changes" : "Add shape"}
          confirmLoading={saving}
          okButtonProps={{ disabled: uploading }}
          destroyOnHidden
          maskClosable={false}
        >
          <Form form={form} layout="vertical">
            <Form.Item
              name="name"
              label="Shape name"
              extra="Write it the way your products name the shape (e.g. Round, Rose Cut), so the photo is matched to them."
              rules={[{ required: true, whitespace: true, message: "Enter a shape name" }]}
            >
              <AutoComplete
                placeholder="e.g. Oval"
                maxLength={60}
                options={productShapes.map((option) => ({ value: option.label }))}
                showSearch={{ filterOption: (input, option) => String(option?.value ?? "").toLowerCase().includes(input.toLowerCase()) }}
              />
            </Form.Item>
            <Form.Item name="photo" label="Photo" extra="One picture, 5MB at most. A square photo on a white background looks best.">
              <ImageUploadList maxCount={1} onUploadingChange={setUploading} />
            </Form.Item>
            <Form.Item name="description" label="Description" extra="One or two sentences shown next to the large photo.">
              <Input.TextArea rows={3} maxLength={400} showCount />
            </Form.Item>
            <Form.Item name="sortOrder" label="Order" extra="Lower numbers come first." rules={[{ required: true, message: "Enter a number" }]}>
              <InputNumber min={0} max={9999} precision={0} style={{ width: 160 }} />
            </Form.Item>
            <Form.Item name="isActive" label="Show on the store" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Form>
        </Modal>
      </AdminLayout>
    </ProtectedRoute>
  );
}
