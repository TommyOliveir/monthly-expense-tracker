import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, Geist_Mono } from "next/font/google";
import { QueryProvider } from "@/shared/providers/QueryProvider";
import { Toaster } from "@/shared/components/ui/sonner";
import {
  APP_DESCRIPTION,
  APP_NAME,
  APP_SHORT_NAME,
} from "@/shared/constants/appMetadata";
import { APP_COLORS } from "@/shared/theme/colors";
import { Navbar } from "@/features/core/navigation/components/Navbar";
import { AuthProvider } from "@/features/core/auth/AuthProvider";
import { InstallHintBanner } from "@/features/core/pwa/components/InstallHintBanner";
import { NewVersionBanner } from "@/features/core/pwa/components/NewVersionBanner";
import { OfflineBanner } from "@/features/core/pwa/components/OfflineBanner";
import { ServiceWorkerRegistrar } from "@/features/core/pwa/components/ServiceWorkerRegistrar";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Pages set only their own name: "Payments" becomes "Payments · KwartaKo".
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  // iOS reads these when the app is added to the home screen.
  appleWebApp: {
    capable: true,
    title: APP_SHORT_NAME,
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: APP_COLORS.background,
  // Lets env(safe-area-inset-*) work, e.g. AddExpenseBar above the home indicator.
  viewportFit: "cover",
};

const RootLayout = ({ children }: LayoutProps<"/">) => {
  return (
    <html
      lang="en-PH"
      className={`${inter.variable} ${fraunces.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <QueryProvider>
          <AuthProvider>
            <Navbar />
            <OfflineBanner />
            <NewVersionBanner />
            <InstallHintBanner hiddenInSegment="(app)" />
            {children}
            <Toaster position="top-center" />
            <ServiceWorkerRegistrar />
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
};

export default RootLayout;
