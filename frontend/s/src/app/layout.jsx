import { Bricolage_Grotesque, Red_Hat_Display, Space_Grotesk } from "next/font/google";
import Providers from "@/components/Providers";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });
const redHat = Red_Hat_Display({ subsets: ["latin"], variable: "--font-redhat" });

export const metadata = {
  title: "AiREC: recommendation engines from your own data",
  description: "Upload your data, train a model and serve recommendations through an API.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${spaceGrotesk.variable} ${redHat.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
