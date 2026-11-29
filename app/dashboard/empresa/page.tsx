/**
 * /dashboard/empresa — Workspace da Empresa Contratante
 * Server Component wrapper que valida a sessão e delega para o Client Component.
 */
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { AuthService } from "@/lib/auth";
import { EmpresaDashboard } from "@/components/workspace/empresa-dashboard";

export default async function EmpresaWorkspacePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("axiom_session")?.value;

  if (!token) redirect("/login");

  const session = await AuthService.verifyToken(token);
  if (!session) redirect("/login");
  if (session.role !== "CONTRATANTE") redirect("/dashboard/freelancer");

  return <EmpresaDashboard session={session} />;
}
