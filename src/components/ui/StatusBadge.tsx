export type TransferStatus = "downloading" | "queued" | "paused" | "completed" | "failed";
export interface StatusBadgeProps { status: TransferStatus; label?: string; }
const defaultLabels: Record<TransferStatus, string> = { downloading: "Downloading", queued: "Queued", paused: "Paused", completed: "Completed", failed: "Failed" };
export function StatusBadge({ status, label }: StatusBadgeProps) {
  return <span className={`status-pill fuze-status fuze-status--${status} ${status}`}><i aria-hidden="true" />{label ?? defaultLabels[status]}</span>;
}
