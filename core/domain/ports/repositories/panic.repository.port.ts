export interface PanicStateResult {
  billing_paused: boolean;
  latencyMs: number;
}

export interface IPanicRepository {
  getStatus(userId?: string): Promise<boolean>;
  setPanicState(paused: boolean, userId?: string): Promise<PanicStateResult>;
}
