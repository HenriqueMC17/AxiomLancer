import Decimal from "decimal.js";
import { Demand } from "@/core/domain/types";
import {
  CreateDemandInput,
  UpdateDemandInput,
  createDemandSchema,
  updateDemandSchema,
} from "@/core/domain/schemas";
import { IDemandRepository } from "@/core/domain/ports/repositories/demand.repository.port";
import { ForbiddenError, NotFoundError, ValidationError } from "@/core/errors/app-error";

/**
 * Service de Dominio para Gestao de Demandas de Empresas Contratantes.
 * Garante validacao Fail Fast, precisao monetaria decimal.js e isolamento Zero Trust por company_id.
 */
export class DemandService {
  constructor(private readonly demandRepo: IDemandRepository) {}

  public async listOpen(): Promise<Demand[]> {
    return this.demandRepo.listOpen();
  }

  public async listByCompany(companyId: string): Promise<Demand[]> {
    if (!companyId || companyId.trim() === "") {
      throw new ValidationError("Identificador da empresa obrigatorio");
    }
    return this.demandRepo.listByCompany(companyId);
  }

  public async create(
    companyId: string,
    companyName: string,
    input: CreateDemandInput
  ): Promise<Demand> {
    if (!companyId || companyId.trim() === "") {
      throw new ValidationError("Identificador da empresa obrigatorio");
    }

    const parsed = createDemandSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("Dados da demanda invalidos", parsed.error.flatten());
    }

    const normalizedBudget = new Decimal(parsed.data.budget)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      .toNumber();

    const demand: Demand = {
      id: `dem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      company_id: companyId,
      company_name: companyName,
      title: parsed.data.title.trim(),
      description: parsed.data.description.trim(),
      category: parsed.data.category.trim(),
      budget: normalizedBudget,
      deadline: parsed.data.deadline,
      required_skills: parsed.data.required_skills.map((s) => s.trim()).filter(Boolean),
      status: "OPEN",
      proposals_count: 0,
      created_at: new Date().toISOString(),
    };

    return this.demandRepo.create(demand);
  }

  public async update(id: string, companyId: string, input: UpdateDemandInput): Promise<Demand> {
    const parsed = updateDemandSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("Dados de atualizacao invalidos", parsed.error.flatten());
    }

    const existing = await this.demandRepo.findById(id);
    if (!existing) {
      throw new NotFoundError("Demanda", id);
    }
    if (existing.company_id !== companyId) {
      throw new ForbiddenError("Voce nao possui permissao para alterar esta demanda.");
    }

    const payload: Partial<Demand> = { ...parsed.data };
    if (parsed.data.budget !== undefined) {
      payload.budget = new Decimal(parsed.data.budget)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
        .toNumber();
    }

    const updated = await this.demandRepo.update(id, companyId, payload);
    if (!updated) {
      throw new NotFoundError("Demanda", id);
    }
    return updated;
  }

  public async delete(id: string, companyId: string): Promise<boolean> {
    const existing = await this.demandRepo.findById(id);
    if (!existing) {
      throw new NotFoundError("Demanda", id);
    }
    if (existing.company_id !== companyId) {
      throw new ForbiddenError("Voce nao possui permissao para remover esta demanda.");
    }
    if (existing.status === "IN_PROGRESS") {
      throw new ValidationError(
        "Nao e possivel remover uma demanda com contrato ativo em execucao."
      );
    }
    return this.demandRepo.delete(id, companyId);
  }
}
