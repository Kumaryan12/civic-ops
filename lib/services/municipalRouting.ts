import { WARD_LOCATIONS } from "@/lib/data";
import type { Complaint } from "@/types";

export const GCC_PUBLIC_CONTACT = {
  phoneLabel: "1913",
  phoneHref: "tel:1913",
  whatsappLabel: "+91 94450 61913",
  whatsappNumber: "919445061913",
  onlineGrievanceUrl: "https://gccservices.chennaicorporation.gov.in/",
  sourceUrl: "https://www.chennaicorporation.gov.in/gcc/",
};

export function getMunicipalRoutingTarget(complaint: Complaint) {
  const wardMatch = WARD_LOCATIONS.find(
    (location) => location.ward === complaint.ward
  );

  const municipalInbox =
    wardMatch?.municipalInbox ??
    `dispatch.${complaint.departmentId || "civic"}@gcc.demo`;

  return {
    to: municipalInbox,
    ward: complaint.ward,
    municipality: complaint.municipality,
    zone: wardMatch?.zone ?? complaint.municipality,
    department: complaint.departmentName,
    publicContact: GCC_PUBLIC_CONTACT,
  };
}

export function getWhatsappComplaintUrl(complaint: Complaint) {
  const text = encodeURIComponent(
    `Hi, I want to follow up on CivicOps complaint ${complaint.id} for ${complaint.issueLabel} in ${complaint.ward}.`
  );

  return `https://wa.me/${GCC_PUBLIC_CONTACT.whatsappNumber}?text=${text}`;
}
