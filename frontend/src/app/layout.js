import "./globals.css";

export const metadata = {
  title: "EnterpriseX | Integrated Finance, Procurement, Inventory & Sales ERP",
  description: "Modular enterprise resource planning platform with grounded AI assistance.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}