// import {
//   Box,
//   Card,
//   Layout,
//   Link,
//   List,
//   Page,
//   Text,
//   BlockStack,
// } from "@shopify/polaris";
// // import { TitleBar } from "@shopify/app-bridge-react";
// import AppBridgeReact from "@shopify/app-bridge-react";
// const { TitleBar, NavMenu } = AppBridgeReact;

// export default function AdditionalPage() {
//   return (
//     <Page>
//       <TitleBar title="Additional page" />
//       <Layout>
//         <Layout.Section>
//           <Card>
//             <BlockStack gap="300">
//               <Text as="p" variant="bodyMd">
//                 The app template comes with an additional page which
//                 demonstrates how to create multiple pages within app navigation
//                 using{" "}
//                 <Link
//                   url="https://shopify.dev/docs/apps/tools/app-bridge"
//                   target="_blank"
//                   removeUnderline
//                 >
//                   App Bridge
//                 </Link>
//                 .
//               </Text>
//               <Text as="p" variant="bodyMd">
//                 To create your own page and have it show up in the app
//                 navigation, add a page inside <Code>app/routes</Code>, and a
//                 link to it in the <Code>&lt;NavMenu&gt;</Code> component found
//                 in <Code>app/routes/app.jsx</Code>.
//               </Text>
//             </BlockStack>
//           </Card>
//         </Layout.Section>
//         <Layout.Section variant="oneThird">
//           <Card>
//             <BlockStack gap="200">
//               <Text as="h2" variant="headingMd">
//                 Resources
//               </Text>
//               <List>
//                 <List.Item>
//                   <Link
//                     url="https://shopify.dev/docs/apps/design-guidelines/navigation#app-nav"
//                     target="_blank"
//                     removeUnderline
//                   >
//                     App nav best practices
//                   </Link>
//                 </List.Item>
//               </List>
//             </BlockStack>
//           </Card>
//         </Layout.Section>
//       </Layout>
//     </Page>
//   );
// }

// function Code({ children }) {
//   return (
//     <Box
//       as="span"
//       padding="025"
//       paddingInlineStart="100"
//       paddingInlineEnd="100"
//       background="bg-surface-active"
//       borderWidth="025"
//       borderColor="border"
//       borderRadius="100"
//     >
//       <code>{children}</code>
//     </Box>
//   );
// }

import { useEffect, useState } from "react";
import {
  Box,
  Card,
  Layout,
  Link,
  List,
  Page,
  Text,
  BlockStack,
} from "@shopify/polaris";

// Lazy-load App Bridge React chỉ trên client
function useAppBridgeReact() {
  const [mod, setMod] = useState(null);
  useEffect(() => {
    let mounted = true;
    import("@shopify/app-bridge-react")
      .then((m) => mounted && setMod(m.default ?? m))
      .catch((e) => console.error("Load app-bridge-react failed", e));
    return () => {
      mounted = false;
    };
  }, []);
  return mod; // { TitleBar, Toast, Modal, NavigationMenu, ... }
}

export default function AdditionalPage() {
  const ABR = useAppBridgeReact();

  return (
    <Page>
      {/* Chỉ render TitleBar khi đã có module trên client */}
      {ABR?.TitleBar && <ABR.TitleBar title="Additional page" />}

      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="300">
              <Text as="p" variant="bodyMd">
                The app template comes with an additional page which
                demonstrates how to create multiple pages within app navigation
                using{" "}
                <Link
                  url="https://shopify.dev/docs/apps/tools/app-bridge"
                  target="_blank"
                  removeUnderline
                >
                  App Bridge
                </Link>
                .
              </Text>
              <Text as="p" variant="bodyMd">
                To create your own page and have it show up in the app
                navigation, add a page inside <Code>app/routes</Code>, and a
                link to it in the <Code>&lt;NavigationMenu&gt;</Code> component
                found in <Code>app/routes/app.jsx</Code>.
              </Text>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section variant="oneThird">
          <Card>
            <BlockStack gap="200">
              <Text as="h2" variant="headingMd">
                Resources
              </Text>
              <List>
                <List.Item>
                  <Link
                    url="https://shopify.dev/docs/apps/design-guidelines/navigation#app-nav"
                    target="_blank"
                    removeUnderline
                  >
                    App nav best practices
                  </Link>
                </List.Item>
              </List>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

function Code({ children }) {
  return (
    <Box
      as="span"
      padding="025"
      paddingInlineStart="100"
      paddingInlineEnd="100"
      background="bg-surface-active"
      borderWidth="025"
      borderColor="border"
      borderRadius="100"
    >
      <code>{children}</code>
    </Box>
  );
}
