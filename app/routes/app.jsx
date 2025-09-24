// app/routes/app.jsx
import { Outlet, useLoaderData, useRouteError } from "@remix-run/react";
import { json } from "@remix-run/node";
import { boundary } from "@shopify/shopify-app-remix/server";
import { AppProvider as ShopifyAppProvider } from "@shopify/shopify-app-remix/react";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import { authenticate } from "../shopify.server";
import { useEffect, useState } from "react";

// chỉ để SSR-safe: render children sau khi có window
function ClientOnly({ children, fallback = null }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? children : fallback;
}

export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

export async function loader({ request }) {
  await authenticate.admin(request);
  const url = new URL(request.url);
  return json({
    apiKey: process.env.SHOPIFY_API_KEY || "",
    host: url.searchParams.get("host") || "",
  });
}

function AppBridgeWrapper({ apiKey, host, children }) {
  const [ABR, setABR] = useState(null);

  useEffect(() => {
    let mounted = true;
    // dynamic import: chỉ chạy ở client
    import("@shopify/app-bridge-react")
      .then((m) => mounted && setABR(m.default ?? m))
      .catch((e) => console.error("Load app-bridge-react failed:", e));
    return () => (mounted = false);
  }, []);

  if (!ABR) return null; // hoặc spinner nhỏ
  const { Provider, NavigationMenu } = ABR;

  return (
    <Provider config={{ apiKey, host, forceRedirect: true }}>
      <NavigationMenu
        navigationLinks={[
          { label: "Home", destination: "/app" },
          { label: "Products", destination: "/app/products/list" },
          { label: "Additional", destination: "/app/additional" },
        ]}
      />
      {children}
    </Provider>
  );
}

export default function AppLayout() {
  const { apiKey, host } = useLoaderData();

  return (
    <ShopifyAppProvider isEmbeddedApp apiKey={apiKey}>
      <ClientOnly>
        <AppBridgeWrapper apiKey={apiKey} host={host}>
          <Outlet />
        </AppBridgeWrapper>
      </ClientOnly>
    </ShopifyAppProvider>
  );
}

export function ErrorBoundary() {
  return boundary.error(useRouteError());
}
export const headers = (args) => boundary.headers(args);

// // app/routes/app.jsx
// import { Outlet, useLoaderData, useRouteError } from "@remix-run/react";
// import { json } from "@remix-run/node";
// import { boundary } from "@shopify/shopify-app-remix/server";
// import { AppProvider as ShopifyAppProvider } from "@shopify/shopify-app-remix/react";
// import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
// import { authenticate } from "../shopify.server";
// import { useEffect, useState } from "react";

// import ClientOnly from "../components/ClientOnly";
// import AppBridgeShell from "../components/AppBridgeShell";

// export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

// export async function loader({ request }) {
//   await authenticate.admin(request);
//   const url = new URL(request.url);
//   return json({
//     apiKey: process.env.SHOPIFY_API_KEY || "",
//     host: url.searchParams.get("host") || "", // BẮT BUỘC cho App Bridge
//   });
// }

// // ✅ NavigationMenu client-only, import ĐỘNG để tránh undefined/SSR
// function ABNavigation() {
//   const [mod, setMod] = useState(null);
//   useEffect(() => {
//     let alive = true;
//     (async () => {
//       const m = await import("@shopify/app-bridge-react");
//       if (alive) setMod(m.default || m);
//     })();
//     return () => {
//       alive = false;
//     };
//   }, []);
//   if (!mod) return null;
//   const { NavigationMenu } = mod;
//   return (
//     <NavigationMenu
//       navigationLinks={[
//         { label: "Home", destination: "/app" },
//         { label: "Products", destination: "/app/products" },
//         { label: "Additional", destination: "/app/additional" },
//       ]}
//     />
//   );
// }

// export default function AppLayout() {
//   const { apiKey, host } = useLoaderData();

//   return (
//     <ShopifyAppProvider isEmbeddedApp apiKey={apiKey}>
//       {/* Chỉ render App Bridge trên client để tránh window/useContext lỗi */}
//       <ClientOnly fallback={<div />}>
//         <AppBridgeShell apiKey={apiKey} host={host}>
//           {/* Dùng NavigationMenu client-only đã import động */}
//           <ABNavigation />
//           <Outlet />
//         </AppBridgeShell>
//       </ClientOnly>
//     </ShopifyAppProvider>
//   );
// }

// export function ErrorBoundary() {
//   return boundary.error(useRouteError());
// }
// export const headers = (args) => boundary.headers(args);
