// app/layout.tsx
import "./globals.css";
import type { ReactNode } from "react";
import ThemeClient from "../components/ThemeClient";

export const metadata = {
  title: "MindPet",
  description: "Local-first mood tracker with pet gamification",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <head />
      <body>
        {/* ThemeClient применяет сохранённую тему и слушает storage/внешние события */}
        <ThemeClient />
        <div id="app-root" className="app-root">
          {children}
        </div>
        <script
          dangerouslySetInnerHTML={{
            __html: "if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>{})}",
          }}
        />
      </body>
    </html>
  );
}
