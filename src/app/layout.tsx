import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Workflow Diff Merge Tool — Browser-Based Code Comparison & Merge",
  description:
    "A production-ready, browser-based diff and merge tool for comparing workflow code, JSON, JavaScript, YAML, XML, and configuration files. Features side-by-side diff view with merge arrows, similar to Meld, Beyond Compare, and WinMerge.",
  keywords: [
    "diff tool",
    "merge tool",
    "code comparison",
    "workflow diff",
    "JSON diff",
    "configuration compare",
    "browser diff",
    "meld alternative",
  ],
  authors: [{ name: "Workflow Diff Merge Tool" }],
  openGraph: {
    title: "Workflow Diff Merge Tool",
    description:
      "Compare and merge workflow code, JSON, and configuration files directly in your browser.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <meta name="theme-color" content="#0d1117" />
        <meta name="color-scheme" content="dark" />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
