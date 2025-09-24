import { Outlet } from "@remix-run/react";
import { useEffect, useState } from "react";

/**
 * Nạp @shopify/app-bridge-react bằng import động chỉ ở client,
 * rồi bọc children bởi <Provider> + render TitleBar/NavigationMenu nếu cần.
 */
export default function AppBridgeShell({ apiKey, host, children }) {
  const [mod, setMod] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      // nạp CJS module chỉ trên client
      const m = await import("@shopify/app-bridge-react");
      if (alive) setMod(m?.default || m); // Vite có thể để exports ở default
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!mod) return null;

  const { Provider, TitleBar, NavigationMenu } = mod; // destructure từ CJS module

  return (
    <Provider config={{ apiKey, host, forceRedirect: true }}>
      {/* Tuỳ ý: gắn thanh tiêu đề & menu điều hướng App Bridge */}
      {TitleBar ? <TitleBar title="My App" /> : null}
      {NavigationMenu ? (
        <NavigationMenu
          navigationLinks={[
            { label: "Home", destination: "/app" },
            { label: "Products", destination: "/app/products" },
            { label: "Additional", destination: "/app/additional" },
          ]}
        />
      ) : null}
      {children}
    </Provider>
  );
}
