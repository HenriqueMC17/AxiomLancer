import { createInvoiceSchema } from "@/core/domain/schemas";
import { CreateInvoiceUseCase } from "@/core/use-cases/create-invoice.use-case";
import { InMemoryClientRepository } from "@/infrastructure/repositories/in-memory/in-memory-client.repository";
import { withAuth, withRole } from "@/app/api/_lib/withAuth";
import { invoiceRepo } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";

const clientRepo = new InMemoryClientRepository();
const createInvoiceUseCase = new CreateInvoiceUseCase(invoiceRepo, clientRepo);

/**
 * GET /api/invoices
 * - CONTRATANTE: lista faturas enderecadas a empresa contratante.
 * - FREELANCER: lista faturas e clientes do freelancer autenticado.
 */
export const GET = withAuth(async (_req, { session }) => {
  try {
    if (session.role === "CONTRATANTE") {
      const invoices = await invoiceRepo.listByCompany(session.userId);
      return ApiResponse.ok({ invoices, clients: [] });
    }
    const [invoices, clients] = await Promise.all([
      invoiceRepo.listByUser(session.userId),
      clientRepo.listByUser(session.userId),
    ]);
    return ApiResponse.ok({ invoices, clients });
  } catch (err) {
    return ApiResponse.error(err);
  }
});

/**
 * POST /api/invoices
 * Emissao de fatura com provisao Simples Nacional e payload BACEN PIX (apenas FREELANCER).
 */
export const POST = withRole(["FREELANCER"], async (req, { session }) => {
  try {
    const body = await req.json();
    const validated = createInvoiceSchema.parse(body);

    const result = await createInvoiceUseCase.execute({
      userId: session.userId,
      clientId: validated.client_id,
      invoiceNumber: validated.invoice_number,
      dueDate: validated.due_date,
      grossValue: validated.gross_value,
      annualRevenueRbt12: validated.annual_revenue_rbt12,
      simplesNacionalType: validated.simples_nacional_type,
      pixKey: validated.pix_key,
      merchantName: validated.merchant_name,
      merchantCity: validated.merchant_city,
    });

    return ApiResponse.ok(result, 201);
  } catch (err) {
    return ApiResponse.error(err);
  }
});
