import { Proposal, ProposalStatus } from "@/core/domain/types";

/**
 * Port para o repositorio de Propostas submetidas por Freelancers para Demandas.
 */
export interface IProposalRepository {
  listByDemand(demandId: string, companyId: string): Promise<Proposal[]>;
  listByFreelancer(freelancerId: string): Promise<Proposal[]>;
  findById(id: string): Promise<Proposal | null>;
  findByDemandAndFreelancer(demandId: string, freelancerId: string): Promise<Proposal | null>;
  create(proposal: Proposal): Promise<Proposal>;
  updateStatus(id: string, status: ProposalStatus): Promise<Proposal | null>;
  rejectOthersForDemand(demandId: string, acceptedProposalId: string): Promise<void>;
}
