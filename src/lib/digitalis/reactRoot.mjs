import React from "react";
import { createRoot } from "react-dom/client";

let mountedView = null;

export function renderReactView(Component, props = {}) {
  const container = document.getElementById("viewRoot");
  if (!container) return;

  if (!mountedView || mountedView.container !== container) {
    mountedView?.root.unmount();
    mountedView = {
      container,
      root: createRoot(container),
    };
  }

  mountedView.root.render(React.createElement(Component, props));
}

export function unmountReactView() {
  if (!mountedView) return;
  mountedView.root.unmount();
  mountedView = null;
}
