import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import ThemedTopLoader from "@/components/ThemedTopLoader";
import PwaRegister from "@/components/PwaRegister";
import InstallPrompt from "@/components/InstallPrompt";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Bizotic",
  description: "ERP + CRM Workflow System",
  manifest: "/manifest.webmanifest",
  // Sprint 4 PR 5: iOS hides apple-touch-icon from manifest and looks for
  // these <link> tags + meta. appleWebApp.capable + statusBarStyle turn off
  // the Safari chrome when the user installs the app from Add to Home Screen.
  icons: {
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "Bizotic",
    statusBarStyle: "default",
  },
};

export const viewport = {
  themeColor: "#14B8A6",
  // Without an explicit viewport meta the App Router default leaves out
  // initialScale, which breaks pinch-zoom on some Android browsers.
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const t = localStorage.getItem('bizotic-theme');
                if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                }
              } catch(e) {}
            `,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider>
          <ThemedTopLoader />
          <PwaRegister />
          <InstallPrompt />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
