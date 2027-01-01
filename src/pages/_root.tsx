import type { ReactNode } from "react";

import { ServiceWorkerRegister } from "../components/service-worker-register";
import { UpdateBanner } from "../components/update-banner";
import { SiteHeader } from "../components/site-header";
import { version } from "../constants/version";
import "../styles.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
        <meta name="theme-color" content="#1a1410" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <title>Beer Truck Race</title>
      </head>
      <body>
        <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-8 px-4 pt-[var(--safe-top)] pb-[calc(var(--safe-bottom)+2rem)]">
          <SiteHeader />
          {children}
          <footer className="mt-auto pt-6 text-center text-xs text-[var(--brewpub-steel)]">
            Created by{" "}
            <a
              href="https://gatorojolab.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-red-600 underline decoration-[var(--brewpub-amber)] underline-offset-2 transition-colors hover:text-white "
            >
              Gato Rojo Lab
            </a>{" "}
            · v{version}
            <span className="sr-only">App version {version} (update checker uses this)</span>
          </footer>
        </div>
        <UpdateBanner />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
