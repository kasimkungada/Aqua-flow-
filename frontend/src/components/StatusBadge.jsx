import { Badge } from "./ui/badge";

const styles = {
  pending: "bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200",
  dispatched: "bg-sky-100 text-sky-800 hover:bg-sky-100 border-sky-200",
  delivered: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-200",
  cancelled: "bg-rose-100 text-rose-800 hover:bg-rose-100 border-rose-200",
  paid: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-200",
  unpaid: "bg-rose-100 text-rose-800 hover:bg-rose-100 border-rose-200",
  partial: "bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200",
};

const labels = {
  pending: "Pending (बाकी)",
  dispatched: "Dispatched (रवाना)",
  delivered: "Delivered (पहुंचा)",
  cancelled: "Cancelled (रद्द)",
  paid: "Paid (चुकाया)",
  unpaid: "Unpaid (बकाया)",
  partial: "Partial (आंशिक)",
};

export default function StatusBadge({ status, testId }) {
  const cls = styles[status] || "bg-slate-100 text-slate-700";
  return (
    <Badge variant="outline" className={`${cls} font-medium border`} data-testid={testId || `status-${status}`}>
      {labels[status] || status}
    </Badge>
  );
}
