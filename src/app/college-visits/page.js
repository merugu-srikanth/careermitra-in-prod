import { permanentRedirect } from "next/navigation";

// College visit photos are listed on Events & Media → Images.
// Each college page now lives at /events/<slug>.
export default function CollegeVisitsPage() {
  permanentRedirect("/events?tab=images");
}
