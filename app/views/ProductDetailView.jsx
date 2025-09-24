// app/views/ProductDetailView.jsx
import {
  Page,
  Layout,
  Card,
  Text,
  Badge,
  Thumbnail,
  Box,
  InlineStack,
  BlockStack,
  IndexTable,
  useIndexResourceState,
  TextField,
  Select,
  Button,
  Banner,
  Modal,
  Frame,
  Toast,
  Tag,
} from "@shopify/polaris";
import { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate } from "@remix-run/react";

// ---------- utils ----------
const shortId = (gid) => (gid ? gid.split("/").pop() : "");
const fmtDT = (iso) => (iso ? new Date(iso).toLocaleString() : "-");
const statusOptions = [
  { label: "Active", value: "ACTIVE" },
  { label: "Draft", value: "DRAFT" },
  { label: "Archived", value: "ARCHIVED" },
];
const statusTone = (status) => {
  switch ((status || "").toUpperCase()) {
    case "ACTIVE":
      return "success";
    case "DRAFT":
      return "attention";
    case "ARCHIVED":
      return "subdued";
    default:
      return "info";
  }
};

// Chặn click vào các cell tự render để không tick cả hàng
const stopCellClick = (e) => {
  e.stopPropagation();
};

// Tạo snapshot để so dirty
const makeSnapshot = (p, rows) => ({
  title: p?.title || "",
  handle: p?.handle || "",
  vendor: p?.vendor || "",
  productType: p?.productType || "",
  status: p?.status || "DRAFT",
  tags: Array.isArray(p?.tags) ? [...p.tags] : [],
  descriptionHtml: p?.descriptionHtml || "",
  variants: rows.map((r) => ({
    id: r.id,
    title: r.title || "",
    sku: r.sku || "",
    price: r.price ?? "",
    compareAtPrice: r.compareAtPrice ?? "",
    barcode: r.barcode || "",
  })),
});

export default function ProductDetailView({
  product,
  images = [],
  variants = [],
  fetcher, // Remix fetcher từ route
  saveResult, // kết quả POST
  onSave, // (productInput, variantsInput) => void
}) {
  const navigate = useNavigate();
  const productId = product?.id;

  // ---------- form states ----------
  const [title, setTitle] = useState(product?.title || "");
  const [handle, setHandle] = useState(product?.handle || "");
  const [vendor, setVendor] = useState(product?.vendor || "");
  const [productType, setProductType] = useState(product?.productType || "");
  const [status, setStatus] = useState(product?.status || "DRAFT");
  const [tags, setTags] = useState(
    Array.isArray(product?.tags) ? product.tags : [],
  );
  const [tagInput, setTagInput] = useState("");
  const [descriptionHtml, setDescriptionHtml] = useState(
    product?.descriptionHtml || "",
  );

  // Biến thể
  const [rows, setRows] = useState(
    variants.map((v) => ({
      id: v.id,
      title: v.title || "",
      sku: v.sku || "",
      price: v.price ?? "",
      compareAtPrice: v.compareAtPrice ?? "",
      barcode: v.barcode || "",
      availableForSale: !!v.availableForSale, // chỉ hiển thị
    })),
  );

  // ---------- selection (chỉ tick qua checkbox) ----------
  const { selectedResources, handleSelectionChange } = useIndexResourceState(
    rows,
    { resourceIDResolver: (i) => i.id },
  );

  // ---------- Toast ----------
  const [toast, setToast] = useState({
    active: false,
    content: "",
    error: false,
  });
  const showToast = (content, isError = false) =>
    setToast({ active: true, content, error: isError });
  const dismissToast = () => setToast((t) => ({ ...t, active: false }));

  // ---------- dirty check + modal ----------
  const [leaveOpen, setLeaveOpen] = useState(false);
  const initialRef = useRef(makeSnapshot(product, rows));

  const currentSnap = useMemo(
    () =>
      makeSnapshot(
        { title, handle, vendor, productType, status, tags, descriptionHtml },
        rows,
      ),
    [title, handle, vendor, productType, status, tags, descriptionHtml, rows],
  );
  const isDirty =
    JSON.stringify(initialRef.current) !== JSON.stringify(currentSnap);

  const handleBack = () => {
    if (isDirty) {
      setLeaveOpen(true);
      return;
    }
    navigate(-1);
  };

  // Reset snapshot sau khi lưu thành công
  const isSaving =
    fetcher &&
    ["loading", "submitting"].includes(fetcher.state) &&
    fetcher.formMethod === "POST";

  useEffect(() => {
    if (saveResult?.ok) {
      initialRef.current = makeSnapshot(
        { title, handle, vendor, productType, status, tags, descriptionHtml },
        rows,
      );
      showToast("Saved successfully");
    }
  }, [
    saveResult,
    title,
    handle,
    vendor,
    productType,
    status,
    tags,
    descriptionHtml,
    rows,
  ]);

  // ---------- success banner/text auto-hide (3s) ----------
  const [showSuccess, setShowSuccess] = useState(false);
  useEffect(() => {
    if (saveResult?.ok) {
      setShowSuccess(true);
      const timer = setTimeout(() => setShowSuccess(false), 3000);
      return () => clearTimeout(timer);
    } else {
      setShowSuccess(false);
    }
  }, [saveResult?.ok]);

  // ---------- helpers ----------
  const addTag = () => {
    const t = (tagInput || "").trim();
    if (!t) return;
    if (!tags.includes(t)) {
      setTags((s) => [...s, t]);
      showToast(`Added tag “${t}”`);
    }
    setTagInput("");
  };

  const removeTag = (t) => {
    setTags((s) => s.filter((x) => x !== t));
    showToast(`Removed tag “${t}”`);
  };

  const updateRow = (id, patch) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const doSave = () => {
    const productInput = {
      id: productId,
      title,
      handle,
      vendor,
      productType,
      status,
      tags,
      descriptionHtml,
    };
    const variantsInput = rows.map((r) => ({
      id: r.id,
      // ⚠️ chỉ gửi các field hợp lệ của ProductVariantsBulkInput
      price: r.price === "" ? null : String(r.price),
      compareAtPrice: r.compareAtPrice === "" ? null : String(r.compareAtPrice),
      barcode: r.barcode || null,
      // title/sku KHÔNG hỗ trợ trong bulkUpdate
    }));

    onSave({ productInput, variantsInput });
  };

  // ---------- render ----------
  return (
    <Frame>
      <Page
        title="Edit product"
        subtitle={
          product?.title
            ? `#${shortId(product.id)} — ${product.title}`
            : undefined
        }
        breadcrumbs={[{ content: "Products", onAction: handleBack }]}
        primaryAction={{ content: "Save", onAction: doSave, loading: isSaving }}
        secondaryActions={[
          { content: "Back", onAction: handleBack },
          product?.id
            ? {
                content: "Open in Admin",
                url: `shopify:admin/products/${shortId(product.id)}`,
              }
            : null,
        ].filter(Boolean)}
      >
        {/* Modal xác nhận rời trang */}
        <Modal
          open={leaveOpen}
          onClose={() => setLeaveOpen(false)}
          title="Rời trang?"
          primaryAction={{
            content: "Rời trang",
            destructive: true,
            onAction: () => {
              setLeaveOpen(false);
              navigate(-1);
            },
          }}
          secondaryActions={[
            { content: "Ở lại", onAction: () => setLeaveOpen(false) },
          ]}
        >
          <Modal.Section>
            <Text as="p">
              Bạn có thay đổi chưa lưu. Bạn có chắc muốn rời khỏi trang?
            </Text>
          </Modal.Section>
        </Modal>

        <Layout>
          {/* Kết quả lưu - success banner tự ẩn sau 3s */}
          {showSuccess && (
            <Layout.Section>
              <Banner tone="success" title="Saved">
                <p>Product has been updated successfully.</p>
              </Banner>
            </Layout.Section>
          )}

          {!!saveResult?.errors?.length && (
            <Layout.Section>
              <Banner tone="critical" title="Failed to save">
                <ul style={{ margin: 0, paddingInlineStart: 18 }}>
                  {saveResult.errors.map((e, idx) => (
                    <li key={idx}>
                      {Array.isArray(e.field) ? e.field.join(".") : ""} —{" "}
                      {e.message}
                    </li>
                  ))}
                </ul>
              </Banner>
            </Layout.Section>
          )}

          {/* Thông tin cơ bản */}
          <Layout.Section>
            <Card>
              <Box padding="400">
                <BlockStack gap="400">
                  <InlineStack gap="300" align="start" wrap>
                    <TextField
                      label="Title"
                      value={title}
                      onChange={setTitle}
                      autoComplete="off"
                    />
                    <TextField
                      label="Handle"
                      value={handle}
                      onChange={setHandle}
                      autoComplete="off"
                    />
                    <TextField
                      label="Vendor"
                      value={vendor}
                      onChange={setVendor}
                      autoComplete="off"
                    />
                    <TextField
                      label="Product type"
                      value={productType}
                      onChange={setProductType}
                      autoComplete="off"
                    />
                    <Select
                      label="Status"
                      options={statusOptions}
                      value={status}
                      onChange={setStatus}
                      helpText={
                        <InlineStack gap="200" align="start">
                          <Badge tone={statusTone(status)}>{status}</Badge>
                        </InlineStack>
                      }
                    />
                  </InlineStack>

                  {/* TAGS */}
                  <div>
                    <Text
                      as="div"
                      variant="bodyMd"
                      tone="subdued"
                      style={{ marginBottom: 6 }}
                    >
                      Tags
                    </Text>
                    <InlineStack gap="200" align="start" wrap>
                      {tags.length ? (
                        tags.map((t) => (
                          <Tag key={t} onRemove={() => removeTag(t)}>
                            {t}
                          </Tag>
                        ))
                      ) : (
                        <Text tone="subdued">No tags</Text>
                      )}
                    </InlineStack>
                    <InlineStack
                      gap="200"
                      align="start"
                      style={{ marginTop: 8 }}
                    >
                      <TextField
                        label="Add tag"
                        labelHidden
                        value={tagInput}
                        onChange={setTagInput}
                        onBlur={addTag}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addTag();
                          }
                        }}
                        autoComplete="off"
                        placeholder="Type a tag then press Enter"
                      />
                      <Button onClick={addTag}>Add</Button>
                    </InlineStack>
                  </div>

                  <TextField
                    label="Description (HTML allowed)"
                    value={descriptionHtml}
                    onChange={setDescriptionHtml}
                    multiline={6}
                    autoComplete="off"
                  />

                  <InlineStack gap="600" wrap>
                    <BlockStack gap="100">
                      <Text as="span" tone="subdued">
                        Created
                      </Text>
                      <Text as="span">{fmtDT(product?.createdAt)}</Text>
                    </BlockStack>
                    <BlockStack gap="100">
                      <Text as="span" tone="subdued">
                        Updated
                      </Text>
                      <Text as="span">{fmtDT(product?.updatedAt)}</Text>
                    </BlockStack>
                  </InlineStack>
                </BlockStack>
              </Box>
            </Card>
          </Layout.Section>

          {/* Bảng Variants: chỉ tick khi click checkbox */}
          <Layout.Section>
            <Card>
              <Box padding="400" paddingBlockEnd="0">
                <Text as="h3" variant="headingMd">
                  Variants ({rows.length})
                </Text>
              </Box>

              <IndexTable
                resourceName={{ singular: "variant", plural: "variants" }}
                itemCount={rows.length}
                selectedItemsCount={selectedResources.length}
                selectedResources={selectedResources}
                onSelectionChange={handleSelectionChange}
                headings={[
                  { title: "Title" },
                  { title: "SKU" },
                  { title: "Price" },
                  { title: "Compare at" },
                  { title: "Barcode" },
                  { title: "Availability" },
                ]}
              >
                {rows.length ? (
                  rows.map((r, index) => (
                    <IndexTable.Row
                      id={r.id}
                      key={r.id}
                      position={index}
                      selected={selectedResources.includes(r.id)}
                    >
                      <IndexTable.Cell>
                        <div
                          onClick={stopCellClick}
                          onMouseDown={stopCellClick}
                        >
                          <TextField
                            label="Title"
                            labelHidden
                            value={r.title}
                            onChange={(v) => updateRow(r.id, { title: v })}
                            autoComplete="off"
                          />
                        </div>
                      </IndexTable.Cell>

                      <IndexTable.Cell>
                        <div
                          onClick={stopCellClick}
                          onMouseDown={stopCellClick}
                        >
                          <TextField
                            label="SKU"
                            labelHidden
                            value={r.sku}
                            onChange={(v) => updateRow(r.id, { sku: v })}
                            autoComplete="off"
                          />
                        </div>
                      </IndexTable.Cell>

                      <IndexTable.Cell>
                        <div
                          onClick={stopCellClick}
                          onMouseDown={stopCellClick}
                        >
                          <TextField
                            label="Price"
                            labelHidden
                            type="number"
                            value={String(r.price ?? "")}
                            onChange={(v) => updateRow(r.id, { price: v })}
                            autoComplete="off"
                            placeholder="e.g. 99.99"
                          />
                        </div>
                      </IndexTable.Cell>

                      <IndexTable.Cell>
                        <div
                          onClick={stopCellClick}
                          onMouseDown={stopCellClick}
                        >
                          <TextField
                            label="Compare at"
                            labelHidden
                            type="number"
                            value={String(r.compareAtPrice ?? "")}
                            onChange={(v) =>
                              updateRow(r.id, { compareAtPrice: v })
                            }
                            autoComplete="off"
                            placeholder="e.g. 129.99"
                          />
                        </div>
                      </IndexTable.Cell>

                      <IndexTable.Cell>
                        <div
                          onClick={stopCellClick}
                          onMouseDown={stopCellClick}
                        >
                          <TextField
                            label="Barcode"
                            labelHidden
                            value={r.barcode}
                            onChange={(v) => updateRow(r.id, { barcode: v })}
                            autoComplete="off"
                          />
                        </div>
                      </IndexTable.Cell>

                      <IndexTable.Cell>
                        <div
                          onClick={stopCellClick}
                          onMouseDown={stopCellClick}
                        >
                          <Badge
                            tone={r.availableForSale ? "success" : "critical"}
                          >
                            {r.availableForSale ? "Available" : "Unavailable"}
                          </Badge>
                        </div>
                      </IndexTable.Cell>
                    </IndexTable.Row>
                  ))
                ) : (
                  <IndexTable.Row id="empty" key="empty" position={0}>
                    <IndexTable.Cell colSpan={6}>
                      <Box padding="400">
                        <Text tone="subdued">No variants</Text>
                      </Box>
                    </IndexTable.Cell>
                  </IndexTable.Row>
                )}
              </IndexTable>

              <Box padding="400" display="flex" gap="200" alignItems="center">
                <Button onClick={doSave} primary loading={isSaving}>
                  Save changes
                </Button>
                {!isSaving && showSuccess && (
                  <Text tone="success">Saved ✓</Text>
                )}
              </Box>
            </Card>
          </Layout.Section>

          {/* Images */}
          <Layout.Section secondary>
            <Card>
              <Box padding="400" paddingBlockEnd="0">
                <Text as="h3" variant="headingMd">
                  Images ({images.length})
                </Text>
              </Box>
              <Box padding="400">
                {images?.length ? (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: 12,
                    }}
                  >
                    {images.map((img) => (
                      <Thumbnail
                        key={img?.id ?? img?.url}
                        source={img?.url ?? ""}
                        alt={img?.altText || "Product image"}
                        size="large"
                      />
                    ))}
                  </div>
                ) : (
                  <Text tone="subdued">No images</Text>
                )}
              </Box>
            </Card>
          </Layout.Section>
        </Layout>
      </Page>

      {/* Toast thông báo (thêm/xóa tag, lưu thành công, …) */}
      {toast.active && (
        <Toast
          content={toast.content}
          onDismiss={dismissToast}
          error={toast.error}
        />
      )}
    </Frame>
  );
}
