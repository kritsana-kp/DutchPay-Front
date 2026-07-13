import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dutch Pay 🐰 หารค่าใช้จ่ายกับเพื่อน",
  description:
    "แอปคำนวณค่าใช้จ่ายหารกันกับเพื่อนๆ อย่างแฟร์และง่ายดาย พร้อมระบบหักลบกลบหนี้อัตโนมัติ",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
