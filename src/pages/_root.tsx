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
        <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col gap-6 px-4 pt-[var(--safe-top)] pb-[var(--safe-bottom)]">
          <SiteHeader />
          {children}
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
