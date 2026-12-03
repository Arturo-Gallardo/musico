import "./globals.css";

export const metadata = {
  title: "Musico",
  description: "Practice finding notes and identifying guitar intervals by ear.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
