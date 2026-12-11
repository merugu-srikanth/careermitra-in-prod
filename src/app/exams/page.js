import ExamsClient from "./ExamsClient";
import ExamsGuide from "./ExamsGuide";
import { generateBreadcrumbSchema } from "@/utils/schemaHelpers";
import { INTERNAL_API_BASE_URL } from "@/utils/api";

const TITLE = "Latest Exams & Important Dates | Career Mitra";
const DESCRIPTION = "Current exams in one place with application start date, last date to apply, exam date and official website links.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "https://careermitra.in/exams" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://careermitra.in/exams",
    type: "website",
    siteName: "Career Mitra",
    images: [{ url: "https://careermitra.in/default_og_image.png" }],
  },
};

// First screen of exams in the server HTML; the browser loads the rest on scroll.
async function getFirstExams() {
  try {
    const res = await fetch(`${INTERNAL_API_BASE_URL}/exams?limit=20`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });
    const json = await res.json();
    return json.success ? json.data : null;
  } catch {
    return null;
  }
}

export default async function ExamsPage() {
  const initial = await getFirstExams();
  const breadcrumb = generateBreadcrumbSchema([
    { name: "Home", item: "/" },
    { name: "Exams", item: "/exams" },
  ]);

  return (
    <div className="pt-24" style={{ fontFamily: "'Poppins', sans-serif" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <ExamsClient initial={initial} />
      <ExamsGuide />
    </div>
  );
}
