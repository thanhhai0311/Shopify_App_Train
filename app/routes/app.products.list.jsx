// app/routes/app.products.jsx
import { json } from "@remix-run/node";
import { useLoaderData, useNavigate, useSearchParams } from "@remix-run/react";
import { authenticate } from "../shopify.server";
import { fetchProducts } from "../models/product.server";
import ProductsView from "../views/ProductsView";

export async function loader({ request }) {
  const url = new URL(request.url);
  const cursor = url.searchParams.get("cursor");
  const dir = url.searchParams.get("dir") || "next";

  const { admin } = await authenticate.admin(request);
  const { items, pageInfo, pageSize } = await fetchProducts(admin, {
    pageSize: 10,
    dir,
    cursor,
  });

  console.log("loader: items=", items, "pageInfo=", pageInfo);

  return json({ items, pageInfo, pageSize });
}

export default function Products() {
  console.log("render Products");

  const data = useLoaderData();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const goNext = () => navigate(`?cursor=${data.pageInfo.endCursor}&dir=next`);
  const goPrev = () =>
    navigate(`?cursor=${data.pageInfo.startCursor}&dir=prev`);

  return (
    <ProductsView
      items={data.items}
      pageInfo={data.pageInfo}
      pageSize={data.pageSize}
      goNext={goNext}
      goPrev={goPrev}
    />
  );
}
