import type { Metadata } from "next";

import PublicTransparencyPage from "@/components/public/PublicTransparencyPage";

export const metadata: Metadata = {
  title: "Public Transparency | CivicOps AI",
  description:
    "Public-safe civic grievance transparency dashboard for Chennai demo data.",
};

export default function TransparencyPage() {
  return <PublicTransparencyPage />;
}
