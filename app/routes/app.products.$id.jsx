// app/routes/app.products.$id.jsx
import {
  useLoaderData,
  useRouteError,
  isRouteErrorResponse,
  useFetcher,
} from "@remix-run/react";

export async function loader({ request, params }) {
  const { json } = await import("@remix-run/node"); // server-only
  const id = params?.id;
  if (!id) throw new Response("Missing product id", { status: 400 });

  const [{ authenticate }, { getProductById }] = await Promise.all([
    import("../shopify.server"),
    import("../models/product.server"),
  ]);

  const { admin } = await authenticate.admin(request);
  const gid = `gid://shopify/Product/${id}`;
  const product = await getProductById(admin, gid);
  if (!product) throw new Response("Product not found", { status: 404 });

  const images = (product.images?.edges ?? [])
    .map((e) => e?.node)
    .filter(Boolean);
  const variants = (product.variants?.edges ?? [])
    .map((e) => e?.node)
    .filter(Boolean);

  return json({ product, images, variants });
}

export async function action({ request, params }) {
  const { json } = await import("@remix-run/node");
  const [{ authenticate }] = await Promise.all([import("../shopify.server")]);
  const { admin } = await authenticate.admin(request);

  const form = await request.formData();
  const payloadStr = form.get("payload");
  if (!payloadStr)
    return json({ ok: false, message: "Missing payload" }, { status: 400 });

  let payload;
  try {
    payload = JSON.parse(payloadStr);
  } catch {
    return json({ ok: false, message: "Invalid JSON" }, { status: 400 });
  }

  const { productInput, variantsInput } = payload;
  // 1) Update product
  const productUpdateResp = await admin.graphql(
    `#graphql
      mutation ProductUpdate($input: ProductInput!) {
        productUpdate(input: $input) {
          product { id title handle status vendor productType tags descriptionHtml }
          userErrors { field message }
        }
      }
    `,
    { variables: { input: productInput } },
  );
  const productUpdateJson = await productUpdateResp.json();
  const pErrors = productUpdateJson?.data?.productUpdate?.userErrors ?? [];

  // 2) Update variants (nếu có)
  let vErrors = [];
  let updatedVariants = null;
  if (Array.isArray(variantsInput) && variantsInput.length) {
    const productId = productInput.id;
    const vResp = await admin.graphql(
      `#graphql
        mutation VariantsBulkUpdate($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
          productVariantsBulkUpdate(productId: $productId, variants: $variants) {
            productVariants { id title sku price compareAtPrice barcode availableForSale }
            userErrors { field message }
          }
        }
      `,
      { variables: { productId, variants: variantsInput } },
    );
    const vJson = await vResp.json();
    vErrors = vJson?.data?.productVariantsBulkUpdate?.userErrors ?? [];
    updatedVariants =
      vJson?.data?.productVariantsBulkUpdate?.productVariants ?? null;
  }

  const errors = [...pErrors, ...vErrors];
  const ok = errors.length === 0;

  return json({
    ok,
    message: ok ? "Saved" : "Save failed",
    errors,
    product: productUpdateJson?.data?.productUpdate?.product ?? null,
    variants: updatedVariants,
  });
}

import ProductDetailView from "../views/ProductDetailView";

export default function ProductDetailRoute() {
  const initial = useLoaderData();
  // dùng fetcher để submit mà không điều hướng
  const fetcher = useFetcher();

  return (
    <ProductDetailView
      {...initial}
      fetcher={fetcher}
      saveResult={fetcher.data}
      onSave={(values) => {
        // values chứa { productInput, variantsInput }
        const fd = new FormData();
        fd.set("payload", JSON.stringify(values));
        fetcher.submit(fd, { method: "post" });
      }}
    />
  );
}

export function ErrorBoundary() {
  const err = useRouteError();
  if (isRouteErrorResponse(err)) {
    return (
      <div style={{ padding: 16 }}>
        <h3>Error {err.status}</h3>
        <pre>{String(err.data ?? "")}</pre>
      </div>
    );
  }
  return (
    <div style={{ padding: 16 }}>
      <h3>Unexpected error</h3>
      <pre>{String(err ?? "")}</pre>
    </div>
  );
}
