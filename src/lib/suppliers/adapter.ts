// Boundary for a future supplier-specific adapter. Do not enable a supplier
// until its authentication, idempotency, callbacks and reconciliation are tested.
export type SupplierRequest = Readonly<{
  idempotencyKey: string;
  externalSku: string;
  playerInput: Readonly<Record<string, string>>;
  maxCost: string;
  currency: string;
}>;

export type SupplierResult = Readonly<{
  reference: string;
  status: "PENDING" | "PROCESSING" | "SUCCEEDED" | "FAILED";
  chargedAmount?: string;
  currency?: string;
}>;

export interface SupplierAdapter {
  /** A retry with the same merchant reference must not deliver again. */
  submit(request: SupplierRequest): Promise<SupplierResult>;
  /** Reconcile an ambiguous timeout before attempting another delivery. */
  lookup(idempotencyKey: string): Promise<SupplierResult | null>;
}
