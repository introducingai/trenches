import type { Metadata } from "next";
import { SiteNav } from "@/components/site-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageProvider } from "@/components/language-provider";
import "./globals.css";
import "./universe.css";

export const metadata: Metadata = {
  title: "The Cut Room | Meme Surgery",
  description: "Same kit. Same clock. Different disease.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#181715" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var saved=localStorage.getItem('meme-surgery-theme');var theme=saved==='light'||saved==='dark'?saved:(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;}catch(e){document.documentElement.dataset.theme='dark';}})();`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var saved=localStorage.getItem('meme-surgery-language');var language=saved==='pt-BR'||saved==='zh-CN'?saved:'en';document.documentElement.dataset.language=language;document.documentElement.lang=language;}catch(e){document.documentElement.dataset.language='en';}})();`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `if (!globalThis.crypto) globalThis.crypto = {}; if (!globalThis.crypto.randomUUID) globalThis.crypto.randomUUID = function () { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); };`,
          }}
        />
      </head>
      <body>
        <LanguageProvider>
          <SiteNav />
          <ThemeToggle />
          <main className="relative z-10 min-h-screen">{children}</main>
        </LanguageProvider>
      </body>
    </html>
  );
}
