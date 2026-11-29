import Decimal from "decimal.js";
import { Contract, MilestoneEscrow, Proposal, User } from "@/core/domain/types";
import { CreateProposalInput, createProposalSchema } from "@/core/domain/schemas";
import { IProposalRepository } from "@/core/domain/ports/repositories/proposal.repository.port";
import { IDemandRepository } from "@/core/domain/ports/repositories/demand.repository.port";
import { IContractRepository } from "@/core/domain/ports/repositories/contract.repository.port";
import { IEscrowRepository } from "@/core/domain/ports/repositories/escrow.repository.port";
import {
  BusinessRuleViolationError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/core/errors/app-error";

export interface AcceptProposalResult {
  proposal: Proposal;
  contract: Contract;
  milestone: MilestoneEscrow;
}

/**
 * Service de Dominio para Orquestracao de Propostas entre Freelancers e Empresas Contratantes.
 * Ao aceitar uma proposta, cria automaticamente Contrato (PENDING_SIGNATURE) e Smart Escrow (LOCKED).
 */
export class ProposalService {
  constructor(
    private readonly proposalRepo: IProposalRepository,
    private readonly demandRepo: IDemandRepository,
    private readonly contractRepo: IContractRepository,
    private readonly escrowRepo: IEscrowRepository
  ) {}

  public async listByFreelancer(freelancerId: string): Promise<Proposal[]> {
    return this.proposalRepo.listByFreelancer(freelancerId);
  }

  public async listByDemand(demandId: string, companyId: string): Promise<Proposal[]> {
    const demand = await this.demandRepo.findById(demandId);
    if (!demand) {
      throw new NotFoundError("Demanda", demandId);
    }
    if (demand.company_id !== companyId) {
      throw new ForbiddenError("Acesso restrito as propostas das demandas da sua empresa.");
    }
    return this.proposalRepo.listByDemand(demandId, companyId);
  }

  public async submit(freelancer: User, input: CreateProposalInput): Promise<Proposal> {
    if (freelancer.role !== "FREELANCER") {
      throw new ForbiddenError("Apenas perfis Freelancer podem enviar propostas.");
    }

    const parsed = createProposalSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("Dados da proposta invalidos", parsed.error.flatten());
    }

    const demand = await this.demandRepo.findById(parsed.data.demand_id);
    if (!demand) {
      throw new NotFoundError("Demanda", parsed.data.demand_id);
    }
    if (demand.status !== "OPEN") {
      throw new BusinessRuleViolationError(
        "DEMAND_NOT_OPEN",
        "Esta demanda nao esta mais aberta para recebimento de propostas."
      );
    }

    const duplicate = await this.proposalRepo.findByDemandAndFreelancer(
      demand.id,
      freelancer.id
    );
    if (duplicate) {
      throw new BusinessRuleViolationError(
        "PROPOSAL_ALREADY_EXISTS",
        "Voce ja enviou uma proposta para esta demanda."
      );
    }

    const normalizedValue = new Decimal(parsed.data.proposed_value)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      .toNumber();

    const proposal: Proposal = {
      id: `prop_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      demand_id: demand.id,
      demand_title: demand.title,
      freelancer_id: freelancer.id,
      freelancer_name: freelancer.name,
      freelancer_specialty: freelancer.specialty,
      freelancer_score: freelancer.current_score,
      company_id: demand.company_id,
      company_name: demand.company_name,
      proposed_value: normalizedValue,
      delivery_days: parsed.data.delivery_days,
      cover_letter: parsed.data.cover_letter.trim(),
      status: "PENDING",
      created_at: new Date().toISOString(),
    };

    return this.proposalRepo.create(proposal);
  }

  public async accept(
    proposalId: string,
    companyId: string,
    companyName: string
  ): Promise<AcceptProposalResult> {
    const proposal = await this.proposalRepo.findById(proposalId);
    if (!proposal) {
      throw new NotFoundError("Proposta", proposalId);
    }
    if (proposal.company_id !== companyId) {
      throw new ForbiddenError("Somente a empresa dona da demanda pode aceitar esta proposta.");
    }
    if (proposal.status !== "PENDING") {
      throw new BusinessRuleViolationError(
        "PROPOSAL_ALREADY_PROCESSED",
        `Proposta ja esta com status ${proposal.status}.`
      );
    }

    const demand = await this.demandRepo.findById(proposal.demand_id);
    if (!demand) {
      throw new NotFoundError("Demanda", proposal.demand_id);
    }

    // 1. Atualiza proposta para ACCEPTED e recusa concorrentes pendentes
    const acceptedProposal = await this.proposalRepo.updateStatus(proposal.id, "ACCEPTED");
    if (!acceptedProposal) {
      throw new NotFoundError("Proposta", proposalId);
    }
    await this.proposalRepo.rejectOthersForDemand(demand.id, proposal.id);

    // 2. Atualiza status da demanda para IN_PROGRESS
    await this.demandRepo.updateStatus(demand.id, "IN_PROGRESS");

    // 3. Cria Contrato formal (PENDING_SIGNATURE) vinculando Freelancer e Empresa
    const startDate = new Date().toISOString().split("T")[0];
    const endDateObj = new Date();
    endDateObj.setDate(endDateObj.getDate() + proposal.delivery_days);
    const endDate = endDateObj.toISOString().split("T")[0];

    const contract: Contract = {
      id: `cnt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      user_id: proposal.freelancer_id,
      client_id: companyId,
      company_id: companyId,
      demand_id: demand.id,
      proposal_id: proposal.id,
      freelancer_name: proposal.freelancer_name,
      client_name: companyName || demand.company_name || "Empresa Contratante",
      title: demand.title,
      description: demand.description,
      contract_value: proposal.proposed_value,
      status: "PENDING_SIGNATURE",
      start_date: startDate,
      end_date: endDate,
      terms_clause:
        `1. OBJETO: Execucao tecnica da demanda "${demand.title}" conforme proposta aceita.\n` +
        `2. PRAZO: Entrega prevista em ate ${proposal.delivery_days} dias corridos a partir do aceite.\n` +
        `3. CUSTODIA E PAGAMENTO: Valor total de R$ ${proposal.proposed_value.toFixed(2)} protegido via Smart Escrow com liquidacao em PIX e split tributario automatizado.`,
      created_at: new Date().toISOString(),
    };

    const createdContract = await this.contractRepo.create(contract);

    // 4. Cria Marco Inicial de Smart Escrow (LOCKED)
    const milestone: MilestoneEscrow = {
      id: `ms_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      contract_id: createdContract.id,
      freelancer_id: proposal.freelancer_id,
      company_id: companyId,
      contract_title: createdContract.title,
      client_name: createdContract.client_name,
      title: `Entrega Principal: ${demand.title}`,
      amount: proposal.proposed_value,
      status: "LOCKED",
    };

    const createdMilestone = await this.escrowRepo.create(milestone);

    return {
      proposal: acceptedProposal,
      contract: createdContract,
      milestone: createdMilestone,
    };
  }

  public async reject(proposalId: string, companyId: string): Promise<Proposal> {
    const proposal = await this.proposalRepo.findById(proposalId);
    if (!proposal) {
      throw new NotFoundError("Proposta", proposalId);
    }
    if (proposal.company_id !== companyId) {
      throw new ForbiddenError("Somente a empresa dona da demanda pode recusar esta proposta.");
    }
    if (proposal.status !== "PENDING") {
      throw new BusinessRuleViolationError(
        "PROPOSAL_ALREADY_PROCESSED",
        `Proposta ja esta com status ${proposal.status}.`
      );
    }

    const updated = await this.proposalRepo.updateStatus(proposalId, "REJECTED");
    if (!updated) {
      throw new NotFoundError("Proposta", proposalId);
    }
    return updated;
  }
}
