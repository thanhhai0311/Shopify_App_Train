// import { Link, Outlet, useLoaderData, useRouteError } from "@remix-run/react";
// import { json } from "@remix-run/node";
// import { boundary } from "@shopify/shopify-app-remix/server";
// import { AppProvider as ShopifyAppProvider } from "@shopify/shopify-app-remix/react";

// import AppBridgeReact from "@shopify/app-bridge-react"; // CJS => default import
// const {
//   Provider: AppBridgeProvider,
//   TitleBar,
//   NavigationMenu,
// } = AppBridgeReact;

// import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
// import { authenticate } from "./shopify.server";
// import ClientOnly from "./components/ClientOnly";

// export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

// export async function loader({ request }) {
//   await authenticate.admin(request); // bắt buộc cho embedded
//   const url = new URL(request.url);
//   return json({
//     apiKey: process.env.SHOPIFY_API_KEY ?? "",
//     host: url.searchParams.get("host") ?? "", // host lấy từ query
//   });
// }

// export default function AppLayout() {
//   const { apiKey, host } = useLoaderData();

//   return (
//     <ShopifyAppProvider isEmbeddedApp apiKey={apiKey}>
//       {/* ✅ Chỉ khởi tạo App Bridge trên client để tránh 'window is not defined' */}
//       <ClientOnly>
//         <AppBridgeProvider config={{ apiKey, host, forceRedirect: true }}>
//           <TitleBar title="My App" />
//           <NavigationMenu
//             navigationLinks={[
//               { label: "Home", destination: "/app" },
//               { label: "Products", destination: "/app/products" },
//               { label: "Additional", destination: "/app/additional" },
//             ]}
//           />
//           <Outlet />
//         </AppBridgeProvider>
//       </ClientOnly>
//     </ShopifyAppProvider>
//   );
// }

// export function ErrorBoundary() {
//   return boundary.error(useRouteError());
// }
// export const headers = (args) => boundary.headers(args);

// app/entry.server.jsx
import { RemixServer } from "@remix-run/react";
import * as ReactDOMServer from "react-dom/server";
import { PassThrough } from "node:stream";

const ABORT_DELAY = 5000;

export default function handleRequest(
  request,
  responseStatusCode,
  responseHeaders,
  remixContext,
) {
  return new Promise((resolve, reject) => {
    let didError = false;

    const { pipe, abort } = ReactDOMServer.renderToPipeableStream(
      <RemixServer context={remixContext} url={request.url} />,
      {
        onShellReady() {
          const body = new PassThrough();
          responseHeaders.set("Content-Type", "text/html");

          resolve(
            new Response(body, {
              status: didError ? 500 : responseStatusCode,
              headers: responseHeaders,
            }),
          );

          pipe(body);
        },
        onShellError(err) {
          reject(err);
        },
        onError(err) {
          didError = true;
          console.error(err);
        },
      },
    );

    setTimeout(abort, ABORT_DELAY);
  });
}
