import { AuthService } from "@/lib/auth";
import { userRegistry } from "@/lib/user-registry";
import { hashPassword } from "@/lib/password";
import { registerSchema } from "@/core/domain/schemas";
import { logger } from "@/lib/logger";
import { ApiResponse } from "@/lib/api-response";
import { BusinessRuleViolationError, ValidationError } from "@/core/errors/app-error";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      throw new ValidationError("Corpo da requisicao JSON invalido.");
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Dados de cadastro invalidos.", {
        fields: parsed.error.flatten().fieldErrors,
        suggestion: "Verifique os campos obrigatorios e tente novamente.",
      });
    }

    const { name, email, password, role, company_name, specialty, pix_key } = parsed.data;
    const normalizedEmail = email.trim().toLowerCase();

    // Executa hash antes da checagem de duplicidade para mitigar timing oracle
    const passwordHash = await hashPassword(password);
    const existing = await userRegistry.findAuthByEmail(normalizedEmail);
    const matchesAdminSeed =
      process.env.ADMIN_EMAIL &&
      normalizedEmail === process.env.ADMIN_EMAIL.trim().toLowerCase();

    if (existing || matchesAdminSeed) {
      throw new BusinessRuleViolationError(
        "DUPLICATE_EMAIL",
        "Ja existe uma conta cadastrada com este e-mail.",
        { suggestion: "Faca login com suas credenciais ou utilize outro e-mail." }
      );
    }

    const user = await userRegistry.create({
      email: normalizedEmail,
      name: name.trim(),
      password_hash: passwordHash,
      role,
      company_name: company_name?.trim(),
      specialty: specialty?.trim(),
      pix_key: pix_key?.trim(),
    });

    const token = await AuthService.createToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      plan: "core",
      role: user.role,
      companyName: user.company_name,
    });

    logger.info("USER_REGISTERED", { userId: user.id, email: user.email, role: user.role });

    const redirect = user.role === "CONTRATANTE" ? "/dashboard/empresa" : "/dashboard/freelancer";
    const response = ApiResponse.ok(
      {
        ok: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          company_name: user.company_name,
        },
        redirect,
      },
      201
    );

    response.cookies.set("axiom_session", token, AuthService.getCookieOptions());
    return response;
  } catch (err) {
    return ApiResponse.error(err);
  }
}
