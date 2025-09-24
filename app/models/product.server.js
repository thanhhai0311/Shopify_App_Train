export async function fetchProducts(
  admin,
  { pageSize = 25, dir = "next", cursor = null },
) {
  const query = `
    query Products($first: Int, $after: String, $last: Int, $before: String) {
      products(first: $first, after: $after, last: $last, before: $before) {
        edges {
          cursor
          node {
            id
            title
            handle
            tags
            images(first: 1) { edges { node { src altText } } }
            variants(first: 1) { edges { node { price } } }
          }
        }
        pageInfo { hasNextPage hasPreviousPage startCursor endCursor }
      }
    }
  `;

  const variables =
    dir === "prev"
      ? { last: pageSize, before: cursor }
      : { first: pageSize, after: cursor };

  const resp = await admin.graphql(query, { variables });
  const jsonBody = await resp.json();
  const data = jsonBody.data.products;

  const items = data.edges.map((e) => {
    const p = e.node;
    return {
      cursor: e.cursor,
      id: p.id,
      title: p.title,
      handle: p.handle,
      tags: p.tags,
      image: p.images?.edges?.[0]?.node?.src || null,
      price: p.variants?.edges?.[0]?.node?.price || "-",
    };
  });

  return { items, pageInfo: data.pageInfo, pageSize };
}

/// app/models/product.server.js
// export async function getProductById(admin, productGID) {
//   const query = `
//     query getProduct($id: ID!) {
//       product(id: $id) {
//         id
//         title
//         handle
//         status
//         vendor
//         productType
//         tags
//         createdAt
//         updatedAt
//         descriptionHtml
//         featuredImage { url altText }           # ✅ ảnh: url
//         images(first: 10) { edges { node { id url altText } } }  # ✅ ảnh: url
//         variants(first: 50) {
//           edges {
//             node {
//               id
//               title
//               sku
//               price
//               compareAtPrice
//               availableForSale
//               barcode
//               # Nếu bạn bật read_inventory có thể thêm cân nặng tại đây:
//               # inventoryItem { measurement { weight { value unit } } }
//               selectedOptions { name value }
//             }
//           }
//         }
//       }
//     }
//   `;

//   const resp = await admin.graphql(query, { variables: { id: productGID } });
//   const body = await resp.json();

//   if (body?.errors?.length) {
//     const msg = body.errors.map((e) => e.message).join("; ");
//     throw new Error(`GraphQL error: ${msg}`);
//   }

//   return body?.data?.product ?? null;
// }

// app/models/product.server.js
export async function getProductById(admin, gid) {
  const query = `#graphql
    query ProductById($id: ID!) {
      product(id: $id) {
        id
        title
        handle
        status
        vendor
        productType
        tags
        createdAt
        updatedAt
        descriptionHtml
        featuredImage { url altText }
        images(first: 10) { edges { node { id url altText } } }
        variants(first: 50) {
          edges {
            node {
              id
              title
              sku
              price
              compareAtPrice
              availableForSale
              barcode
              selectedOptions { name value }
            }
          }
        }
      }
    }`;

  const res = await admin.graphql(query, { variables: { id: gid } });
  const json = await res.json();
  if (json.errors) {
    throw new Error(JSON.stringify(json.errors));
  }
  return json?.data?.product ?? null;
}
