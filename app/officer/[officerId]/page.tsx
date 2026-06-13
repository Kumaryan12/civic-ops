import DepartmentOfficerRolePage from "@/components/role-pages/DepartmentOfficerRolePage";

interface OfficerDepartmentPageProps {
  params: {
    officerId: string;
  };
}

export default function OfficerDepartmentPage({
  params,
}: OfficerDepartmentPageProps) {
  return <DepartmentOfficerRolePage officerId={params.officerId} />;
}
