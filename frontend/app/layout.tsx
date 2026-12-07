import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Scoutbook | Opponent Scouting Search",
  description: "Explore a fictional football scouting collection by asking a question about an opponent.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}