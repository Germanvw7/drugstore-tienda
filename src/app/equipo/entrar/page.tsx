import { redirect } from "next/navigation";
import StaffLoginForm from "@/components/equipo/StaffLoginForm";
import { currentStaff } from "@/lib/staff";

export default async function StaffLoginPage() {
  if (await currentStaff()) redirect("/equipo/pedidos");
  return <StaffLoginForm />;
}
