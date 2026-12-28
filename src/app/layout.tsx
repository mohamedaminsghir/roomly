import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getLocale } from "@/lib/i18n";
import { localeDir } from "@/lib/i18n/config";
import { THEME_COOKIE, DEFAULT_ORG_NAME } from "@/lib/constants";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const jar = await cookies();
  const org = DEFAULT_ORG_NAME;
  return {
    title: {
      default: `${org} — Meeting Rooms`,
      template: `%s · ${org}`,
    },
    description: "Roomly — plateforme professionnelle de réservation de salles de réunion.",
    icons: {
      icon: [
        {
          url:
            "data:image/svg+xml," +
            encodeURIComponent(
              `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0d9488"/><path fill="#fff" d="M9 10.5A2.5 2.5 0 0 1 11.5 8h9A2.5 2.5 0 0 1 23 10.5v7a2.5 2.5 0 0 1-2.5 2.5H14l-4.2 3.5c-.6.5-1.5 0-1.5-.8v-12Z"/></svg>`
            ),
          type: "image/svg+xml",
        },
      ],
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const locale = await getLocale();
  const theme = jar.get(THEME_COOKIE)?.value === "dark" ? "dark" : "";

  return (
    <html lang={locale} dir={localeDir(locale)} className={theme} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Arabic:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
