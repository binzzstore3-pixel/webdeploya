import "./globals.css";
import { Sora } from "next/font/google";

const sora = Sora({ subsets: ["latin"] });
export const metadata = { title: process.env.NEXT_PUBLIC_APP_NAME || "BINZZ DEPLOY", description: "Deploy Website ke Vercel dengan Mudah" };

export default function RootLayout({ children }) {
  return <html lang="id"><body className={sora.className}>{children}</body></html>;
}
