/**
 * /dashboard/freelancer — Workspace do Freelancer
 * Server Component wrapper que valida a sessão e delega para o Client Component.
 * Protege a rota no servidor (Zero Trust / BOLA-safe).
 */
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { AuthService } from "@/lib/auth";
import { FreelancerDashboard } from "@/components/workspace/freelancer-dashboard";

export default async function FreelancerWorkspacePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("axiom_session")?.value;

  if (!token) redirect("/login");

  const session = await AuthService.verifyToken(token);
  if (!session) redirect("/login");
  if (session.role !== "FREELANCER") redirect("/dashboard/empresa");

  return <FreelancerDashboard session={session} />;
}
