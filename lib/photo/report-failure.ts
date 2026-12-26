export type ReportFailureReason = "report-refused" | "report-incomplete";

// Carry only a local classification. Never retain provider text or the reply.
export class ReportFailure extends Error {
  readonly reason: ReportFailureReason;

  constructor(reason: ReportFailureReason) {
    super("Report unavailable");
    this.reason = reason;
  }
}
