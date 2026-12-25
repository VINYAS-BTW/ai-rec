import { Bricolage_Grotesque, Red_Hat_Display, Space_Grotesk } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });
const redHat = Red_Hat_Display({ subsets: ["latin"], variable: "--font-redhat" });

export const metadata = {
  title: "Customer app for AiREC",
  description: "Plays the part of a customer: registers an app, asks AiREC for recommendations and receives its webhooks.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${spaceGrotesk.variable} ${redHat.variable}`}>
      <body>{children}</body>
    </html>
  );
}
