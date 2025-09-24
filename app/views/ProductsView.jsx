// app/views/ProductsView.jsx
import {
  Page,
  Card,
  IndexTable,
  Text,
  Pagination,
  Box,
  Thumbnail,
  useIndexResourceState,
  Badge,
  Button,
} from "@shopify/polaris";
import { Link, useNavigate } from "@remix-run/react";
import { useMemo } from "react";
import { useConfirmModal, useToastMsg } from "../lib/appBridgeHooks";

const toShortId = (gid) => gid.replace("gid://shopify/Product/", "");

// ✅ chặn chọn hàng khi click vào ô không phải checkbox
function stopRowSelect(e) {
  e.preventDefault();
  e.stopPropagation();
}

export default function ProductsView({
  items,
  pageInfo,
  pageSize,
  goNext,
  goPrev,
}) {
  const navigate = useNavigate();
  const { selectedResources, allResourcesSelected, handleSelectionChange } =
    useIndexResourceState(items, { resourceIDResolver: (item) => item.id });

  const { open: openConfirm } = useConfirmModal();
  const toast = useToastMsg();

  const itemCount = items.length;
  const headings = useMemo(
    () => [
      { title: "Image" },
      { title: "Title" },
      { title: "Price" },
      { title: "Tags" },
    ],
    [],
  );

  const onBulkDelete = () => {
    if (selectedResources.length === 0) {
      toast("Hãy chọn ít nhất 1 sản phẩm", { isError: true });
      return;
    }
    openConfirm({
      title: "Xoá sản phẩm",
      message: `Bạn có chắc chắn xoá ${selectedResources.length} sản phẩm?`,
      onConfirm: async () => {
        // TODO: gọi action xoá
        toast("Đã xoá!", {});
      },
      onCancel: () => toast("Đã huỷ", {}),
    });
  };

  return (
    <Page title={`Products (${itemCount}${itemCount === pageSize ? "+" : ""})`}>
      <Card>
        {itemCount === 0 ? (
          <Box padding="400">
            <Text as="p">Chưa có sản phẩm.</Text>
          </Box>
        ) : (
          <>
            <Box padding="400" paddingBlockEnd="0">
              <Button tone="critical" onClick={onBulkDelete}>
                Xoá đã chọn
              </Button>
            </Box>

            <IndexTable
              resourceName={{ singular: "product", plural: "products" }}
              itemCount={itemCount}
              selectedItemsCount={
                allResourcesSelected ? "All" : selectedResources.length
              }
              onSelectionChange={handleSelectionChange}
              selectedResources={selectedResources}
              allResourcesSelected={allResourcesSelected}
              headings={headings}
            >
              {items.map((item, index) => (
                <IndexTable.Row
                  id={item.id}
                  key={item.id}
                  position={index}
                  selected={selectedResources.includes(item.id)}
                >
                  {/* Cột 1 (Image) -> KHÔNG chặn: vì đây chứa checkbox mặc định của Polaris */}
                  <IndexTable.Cell>
                    <div onClick={stopRowSelect} onMouseDown={stopRowSelect}>
                      {item.image ? (
                        <Thumbnail
                          source={item.image}
                          alt={item.title}
                          size="small"
                        />
                      ) : (
                        <Thumbnail source="" alt="No image" size="small" />
                      )}
                    </div>
                  </IndexTable.Cell>

                  {/* Cột 2 (Title) -> CHẶN bubbling để không tick khi click */}
                  <IndexTable.Cell>
                    <div onClick={stopRowSelect} onMouseDown={stopRowSelect}>
                      <Link
                        to={`/app/products/${toShortId(item.id)}`}
                        prefetch="none"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {item.title}
                      </Link>
                    </div>
                  </IndexTable.Cell>

                  {/* Cột 3 (Price) */}
                  <IndexTable.Cell>
                    <div onClick={stopRowSelect} onMouseDown={stopRowSelect}>
                      <Text as="span">${item.price}</Text>
                    </div>
                  </IndexTable.Cell>

                  {/* Cột 4 (Tags) */}
                  <IndexTable.Cell>
                    <div onClick={stopRowSelect} onMouseDown={stopRowSelect}>
                      {item.tags?.length ? (
                        item.tags.map((t) => (
                          <Badge key={t} tone="info" style={{ marginRight: 6 }}>
                            {t}
                          </Badge>
                        ))
                      ) : (
                        <Text as="span" tone="subdued">
                          No tags
                        </Text>
                      )}
                    </div>
                  </IndexTable.Cell>

                  {/* <IndexTable.Cell>
                    <div onClick={stopRowSelect} onMouseDown={stopRowSelect}>
                      <link rel="stylesheet" href="app/products/tests" />
                    </div>
                  </IndexTable.Cell> */}
                </IndexTable.Row>
              ))}
            </IndexTable>

            <Box padding="400">
              <Pagination
                hasPrevious={pageInfo.hasPreviousPage}
                onPrevious={goPrev}
                hasNext={pageInfo.hasNextPage}
                onNext={goNext}
              />
            </Box>
          </>
        )}
      </Card>
    </Page>
  );
}
