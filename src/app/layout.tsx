import type { Metadata } from "next";
import { AppShell } from "@/components/shared/AppShell";
import { SessionProvider } from "@/lib/session/SessionStore";
import "./globals.css";

export const metadata: Metadata = {
  title: "TicketConvert | Travel Ticket PDF to Excel",
  description:
    "Browser-only travel ticket converter. Extract train, bus and flight PDFs locally and download Excel. No server storage.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <SessionProvider>
          <AppShell>{children}</AppShell>
        </SessionProvider>
      </body>
    </html>
  );
}
