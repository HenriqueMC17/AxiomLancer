import { describe, it, expect, beforeEach } from "vitest";
import { DemandService } from "@/core/services/demand.service";
import { ProposalService } from "@/core/services/proposal.service";
import { ContractService } from "@/core/services/contract.service";
import { InMemoryDemandRepository } from "@/infrastructure/repositories/in-memory/in-memory-demand.repository";
import { InMemoryProposalRepository } from "@/infrastructure/repositories/in-memory/in-memory-proposal.repository";
import { InMemoryContractRepository } from "@/infrastructure/repositories/in-memory/in-memory-contract.repository";
import { InMemoryEscrowRepository } from "@/infrastructure/repositories/in-memory/in-memory-escrow.repository";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  BusinessRuleViolationError,
  ForbiddenError,
  ValidationError,
} from "@/core/errors/app-error";
import type { User } from "@/core/domain/types";

describe("Dual-Role Marketplace Flow (Demand -> Proposal -> Contract -> Escrow)", () => {
  let demandRepo: InMemoryDemandRepository;
  let proposalRepo: InMemoryProposalRepository;
  let contractRepo: InMemoryContractRepository;
  let escrowRepo: InMemoryEscrowRepository;
  let demandService: DemandService;
  let proposalService: ProposalService;
  let contractService: ContractService;

  const companyId = "emp_001";
  const companyName = "Acme Tech Ltda.";

  const freelancerA: User = {
    id: "freel_a",
    email: "alice@dev.io",
    name: "Alice Engenheira",
    role: "FREELANCER",
    specialty: "Backend & FinTech",
    pix_key: "alice@dev.io",
    billing_paused: false,
    current_score: 4.9,
    created_at: new Date().toISOString(),
  };

  const freelancerB: User = {
    ...freelancerA,
    id: "freel_b",
    email: "bob@dev.io",
    name: "Bob Arquiteto",
  };

  const companyAsUser: User = {
    id: companyId,
    email: "cto@acmetech.io",
    name: "Carlos CTO",
    role: "CONTRATANTE",
    company_name: companyName,
    billing_paused: false,
    current_score: 5.0,
    created_at: new Date().toISOString(),
  };

  beforeEach(() => {
    demandRepo = new InMemoryDemandRepository();
    proposalRepo = new InMemoryProposalRepository();
    contractRepo = new InMemoryContractRepository();
    escrowRepo = new InMemoryEscrowRepository();

    demandService = new DemandService(demandRepo);
    proposalService = new ProposalService(proposalRepo, demandRepo, contractRepo, escrowRepo);
    contractService = new ContractService(contractRepo);
  });

  it("deve gerar e verificar hash de senha com scrypt e protecao timing-safe", async () => {
    const hash = await hashPassword("MinhaSenhaForte!2026");
    expect(hash).toContain(":");
    expect(await verifyPassword("MinhaSenhaForte!2026", hash)).toBe(true);
    expect(await verifyPassword("SenhaErrada!2026", hash)).toBe(false);
  });

  it("deve criar demanda com arredondamento decimal.js e bloquear edicao por outra empresa (Zero Trust)", async () => {
    const created = await demandService.create(companyId, companyName, {
      title: "Motor de Conciliacao Bancaria",
      description: "Implementar conciliacao deterministica com webhook BACEN PIX e Clean Architecture.",
      category: "FinTech & Pagamentos",
      budget: 14500.556,
      deadline: "2026-12-30",
      required_skills: ["TypeScript", "Next.js", "Zod"],
    });

    expect(created.budget).toBe(14500.56);
    expect(created.status).toBe("OPEN");

    await expect(
      demandService.update(created.id, "emp_invasora", { title: "Alterado indevidamente" })
    ).rejects.toThrow(ForbiddenError);

    await expect(
      demandService.delete(created.id, "emp_invasora")
    ).rejects.toThrow(ForbiddenError);
  });

  it("deve impedir CONTRATANTE de enviar proposta e impedir duplicidade de proposta do mesmo Freelancer", async () => {
    const demand = await demandService.create(companyId, companyName, {
      title: "Dashboard Observabilidade SRE",
      description: "Painel em tempo real com telemetria e alertas criticos de latencia.",
      category: "Arquitetura Cloud & DevOps",
      budget: 9000,
      deadline: "2026-12-25",
      required_skills: ["React", "TypeScript"],
    });

    await expect(
      proposalService.submit(companyAsUser, {
        demand_id: demand.id,
        proposed_value: 8500,
        delivery_days: 10,
        cover_letter: "Tentativa de submissao por perfil empresa contratante deve falhar.",
      })
    ).rejects.toThrow(ForbiddenError);

    const prop = await proposalService.submit(freelancerA, {
      demand_id: demand.id,
      proposed_value: 8500,
      delivery_days: 10,
      cover_letter: "Entregarei arquitetura hexagonal completa com testes automatizados.",
    });

    expect(prop.status).toBe("PENDING");

    await expect(
      proposalService.submit(freelancerA, {
        demand_id: demand.id,
        proposed_value: 8200,
        delivery_days: 9,
        cover_letter: "Segunda proposta duplicada do mesmo freelancer na mesma demanda.",
      })
    ).rejects.toThrow(BusinessRuleViolationError);
  });

  it("ao aceitar proposta deve recusar concorrentes, gerar contrato PENDING_SIGNATURE, escrow LOCKED e exigir assinatura da Empresa", async () => {
    const demand = await demandService.create(companyId, companyName, {
      title: "Gateway de Pagamentos Multi-Tenant",
      description: "Implementacao completa de split tributario e cobranca recorrente via PIX.",
      category: "FinTech & Pagamentos",
      budget: 20000,
      deadline: "2026-12-31",
      required_skills: ["Node.js", "TypeScript"],
    });

    const propA = await proposalService.submit(freelancerA, {
      demand_id: demand.id,
      proposed_value: 18500,
      delivery_days: 15,
      cover_letter: "Solucao orientada a Ports & Adapters com cobertura minima de 90% nos testes.",
    });

    const propB = await proposalService.submit(freelancerB, {
      demand_id: demand.id,
      proposed_value: 19500,
      delivery_days: 20,
      cover_letter: "Entrega estruturada em dois marcos semanais com homologacao automatizada.",
    });

    const accepted = await proposalService.accept(propA.id, companyId, companyName);

    expect(accepted.proposal.status).toBe("ACCEPTED");
    expect(accepted.contract.status).toBe("PENDING_SIGNATURE");
    expect(accepted.contract.user_id).toBe(freelancerA.id);
    expect(accepted.contract.company_id).toBe(companyId);
    expect(accepted.milestone.status).toBe("LOCKED");
    expect(accepted.milestone.amount).toBe(18500);

    // Concorrente B deve ter sido recusada automaticamente
    const updatedB = await proposalRepo.findById(propB.id);
    expect(updatedB?.status).toBe("REJECTED");

    // Demanda nao pode mais ser deletada enquanto IN_PROGRESS
    await expect(demandService.delete(demand.id, companyId)).rejects.toThrow(ValidationError);

    // Freelancer nao pode assinar no lugar da Empresa Contratante
    await expect(
      contractService.accept(accepted.contract.id, freelancerA.id, {
        signer_name: "Alice Self",
        signer_email: "alice@dev.io",
        confirm_terms: true,
      })
    ).rejects.toThrow(BusinessRuleViolationError);

    // Empresa Contratante assina digitalmente e ativa o contrato
    const signed = await contractService.accept(accepted.contract.id, companyId, {
      signer_name: "Carlos CTO",
      signer_email: "cto@acmetech.io",
      confirm_terms: true,
    });
    expect(signed.status).toBe("ACTIVE");
    expect(signed.signature_hash).toBeDefined();
  });
});
