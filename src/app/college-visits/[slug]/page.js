import { permanentRedirect } from "next/navigation";

// Old address → college pages now live at /events/<slug> (308 permanent, keeps Google rankings).
export default async function OldCollegeVisitPage({ params }) {
  const { slug } = await params;
  permanentRedirect(`/events/${encodeURIComponent(slug)}`);
}
