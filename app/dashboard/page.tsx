import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { AuthService } from "@/lib/auth";

/**
 * /dashboard — redireciona para o workspace correto baseado no role do JWT.
 * Server Component: lê o cookie no servidor (Zero Trust — nunca confia no cliente).
 */
export default async function DashboardRedirectPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("axiom_session")?.value;

  if (!token) {
    redirect("/login");
  }

  const session = await AuthService.verifyToken(token);
  if (!session) {
    redirect("/login");
  }

  if (session.role === "CONTRATANTE") {
    redirect("/dashboard/empresa");
  }

  redirect("/dashboard/freelancer");
}
