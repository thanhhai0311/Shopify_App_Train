// app/lib/appBridgeHooks.js
import * as AppBridgeReactNS from "@shopify/app-bridge-react";
const AppBridgeReact = AppBridgeReactNS?.default || AppBridgeReactNS;
const { useAppBridge } = AppBridgeReact;

import * as ActionsNS from "@shopify/app-bridge/actions";
const Actions = ActionsNS?.default || ActionsNS;
const { Modal, Toast, Button } = Actions;

import { useCallback, useRef } from "react";

// Confirm modal (App Bridge v3 actions)
export function useConfirmModal() {
  const app = useAppBridge?.();
  const modalRef = useRef(null);

  const open = useCallback(
    ({ title, message, onConfirm, onCancel }) => {
      if (!app || !Modal || !Button) {
        console.warn("[useConfirmModal] AppBridge not ready");
        return;
      }

      // Tạo Button actions ĐÚNG CHUẨN v3
      const okButton = Button.create(app, { label: "OK" });
      const cancelButton = Button.create(app, { label: "Cancel" });

      const unsubOk = okButton.subscribe(Button.Action.CLICK, () => {
        try {
          onConfirm?.();
        } finally {
          modalRef.current?.dispatch(Modal.Action.CLOSE);
        }
      });
      const unsubCancel = cancelButton.subscribe(Button.Action.CLICK, () => {
        try {
          onCancel?.();
        } finally {
          modalRef.current?.dispatch(Modal.Action.CLOSE);
        }
      });

      // (Quan trọng) luôn tạo modal mới để tránh giữ options sai trước đó
      if (modalRef.current) {
        modalRef.current.unsubscribe(); // cleanup mọi subscription cũ
        modalRef.current = null;
      }

      modalRef.current = Modal.create(app, {
        title,
        message, // hoặc dùng `url` nếu muốn render route trong iframe
        size: "medium", // 'small' | 'medium' | 'large' (chữ thường)
        footer: {
          buttons: {
            primary: okButton,
            secondary: [cancelButton], // mảng Button actions
          },
        },
      });

      // Khi modal đóng, huỷ sub của buttons để tránh memory leak
      modalRef.current.subscribe(Modal.Action.CLOSE, () => {
        try {
          unsubOk?.();
          unsubCancel?.();
        } catch {}
      });

      modalRef.current.dispatch(Modal.Action.OPEN);
    },
    [app],
  );

  return { open };
}

export function useToastMsg() {
  const app = useAppBridge?.();
  return useCallback(
    (message, opts = {}) => {
      if (!app || !Toast) return;
      const t = Toast.create(app, {
        message,
        duration: opts.duration ?? 3000,
        isError: !!opts.isError,
      });
      t.dispatch(Toast.Action.SHOW);
    },
    [app],
  );
}
