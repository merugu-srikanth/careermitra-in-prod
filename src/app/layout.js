import SiteHeaderAd from "@/components/Ads/SiteHeaderAd";
import VignetteScrollFix from "@/components/Ads/VignetteScrollFix";
import "./globals.css";
import "react-toastify/dist/ReactToastify.css";
import Script from "next/script";
import { Poppins } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { JobProvider } from "@/context/JobContext";
import { BlogProvider } from "@/context/BlogContext";
import { ToastContainer } from "react-toastify";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PWAUpdatePrompt from "@/components/PWAUpdatePrompt";
import SplashLoader from "@/components/SplashLoader";
import FloatingChatSupport from "@/components/FloatingChatSupport";
import FirebaseNotificationHelper from "@/components/FirebaseNotificationHelper";
import { INTERNAL_API_BASE_URL } from "@/utils/api";
import { Suspense } from "react";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://careermitra.in"),
  title: "Career Mitra - India's Job & Career Portal",
  description: "Government jobs, internships, events and career guidance portal for students and job seekers in India.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon" },
      { url: "/favicon.png", type: "image/png" },
      { url: "/favicon.svg", type: "image/svg+xml" }
    ],
    shortcut: "/favicon.ico",
    apple: "/favicon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Career Mitra",
  },
  verification: {
    google: "N1Wle3T0u-Ls4OBX9vAHKSWa_inKdC_oqjoirpFOFyo",
  },
  openGraph: {
    type: "website",
    siteName: "Career Mitra",
    images: [{ url: "https://careermitra.in/default_og_image.png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Career Mitra - India's Job & Career Portal",
    description: "Government jobs, internships, events and career guidance portal for students and job seekers in India.",
    images: ["https://careermitra.in/default_og_image.png"],
  },
};

async function getFooterCategories() {
  try {
    const res = await fetch(`${INTERNAL_API_BASE_URL}/blogs/filters`, {
      next: { revalidate: 3600 },
    });
    const data = await res.json();
    const d = data.data || data;
    return {
      parents: Array.isArray(d?.parents) ? d.parents : [],
      children: Array.isArray(d?.children) ? d.children : [],
    };
  } catch (err) {
    console.error("Failed to fetch footer categories on server:", err);
    return { parents: [], children: [] };
  }
}

export default async function RootLayout({ children }) {
  const footerCategories = await getFooterCategories();

  return (
    // data-scroll-behavior: Next turns the global smooth scroll off while changing pages,
    // so a new page opens at the top instantly instead of animating up from the footer.
    <html lang="en-IN" className={poppins.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Google AdSense — in <head> of the server HTML so Google's site check finds it */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4115444466556482"
          // Google's sticky "anchor" ads only at the bottom — at the top they cover the navbar and leave a gap
          data-overlays="bottom"
          crossOrigin="anonymous"
        />
      </head>
      <body suppressHydrationWarning>
        {/* Google tag (gtag.js) */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-580RJ53PGL"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-580RJ53PGL');
          `}
        </Script>
        <SplashLoader />
        <VignetteScrollFix />
        <AuthProvider>
          <JobProvider>
            <BlogProvider>
              <ToastContainer position="top-right" autoClose={5000} />
              <Navbar initialCategories={footerCategories} />
              <SiteHeaderAd>{children}</SiteHeaderAd>
              <Footer initialCategories={footerCategories} />
              <FloatingChatSupport />
              <FirebaseNotificationHelper />
              <PWAUpdatePrompt />
            </BlogProvider>
          </JobProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
