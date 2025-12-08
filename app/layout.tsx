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
      <body style={{ margin: 0, minHeight: "100vh", background: "transparent" }}>
        {/* ThemeClient применяет сохранённую тему и слушает storage/внешние события */}
        <ThemeClient />

        {/* Global brand header (центрально сверху) */}
        <header
          aria-label="MindPet header"
          style={{
            position: "sticky",
            top: 0,
            zIndex: 60,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            padding: "10px 16px",
            backdropFilter: "saturate(120%) blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
            background: "linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0))",
            boxShadow: "0 1px 0 rgba(0,0,0,0.04)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ fontWeight: 900, fontSize: 20, letterSpacing: "-0.02em" }}>MindPet</div>
          </div>
          <div style={{ fontSize: 12, opacity: 0.85, marginTop: 4 }}>
            Отслеживай настроение, веди дневник и заботься о питомце
          </div>
        </header>

        <div id="app-root" className="app-root" style={{ paddingTop: 8 }}>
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
