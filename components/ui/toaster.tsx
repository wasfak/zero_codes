"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      theme="dark"
      position="bottom-right"
      toastOptions={{
        className:
          "!bg-neutral-900 !border !border-neutral-800 !text-neutral-100",
      }}
    />
  );
}
