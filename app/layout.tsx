import "./globals.css";
import { agency } from "@/lib/model";
export const metadata = {
  title: agency.name,
  description: agency.description,
  icons: { icon: "/media/favicon.svg" },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#102a2b",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
