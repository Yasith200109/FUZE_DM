export type TransferStatus = "downloading" | "paused" | "completed";

export interface StatusBadgeProps {
  status: TransferStatus;
  label?: string;
}

const defaultLabels: Record<TransferStatus, string> = {
  downloading: "Downloading",
  paused: "Paused",
  completed: "Completed",
};

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <span className={`status-pill fuze-status fuze-status--${status} ${status}`}>
      <i aria-hidden="true" />
      {label ?? defaultLabels[status]}
    </span>
  );
}
