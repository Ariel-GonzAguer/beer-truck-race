import type { ReactNode } from "react";

import { SiteHeader } from "../components/site-header";
import "../styles.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <title>Beer Truck Race</title>
      </head>
      <body>
        <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-8 px-4 pt-[var(--safe-top)] pb-[calc(var(--safe-bottom)+2rem)]">
          <SiteHeader />
          {children}
          <footer className="mt-auto pt-6 text-center text-xs text-[var(--brewpub-steel)]">
            Beer Truck Race · 3D races brewed with Phaser + Waku + PocketBase
          </footer>
        </div>
      </body>
    </html>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
