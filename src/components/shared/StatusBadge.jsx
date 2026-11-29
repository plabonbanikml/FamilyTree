import {
  CircleCheck,
  CircleAlert,
  TriangleAlert,
  Info,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES = {
  success: {
    icon: CircleCheck,
    className: "border-success bg-success-soft text-success",
  },
  danger: {
    icon: CircleAlert,
    className: "border-danger bg-danger-soft text-danger",
  },
  emergency: {
    icon: ShieldAlert,
    className: "border-emergency bg-emergency-soft text-emergency",
  },
  warning: {
    icon: TriangleAlert,
    className: "border-warning bg-warning-soft text-warning",
  },
  information: {
    icon: Info,
    className: "border-information bg-information-soft text-information",
  },
};

export function StatusBadge({ status = "information", children, className }) {
  const { icon: Icon, className: colors } =
    STATUS_STYLES[status] ?? STATUS_STYLES.information;
  return (
    <Badge variant="outline" className={cn(colors, className)}>
      <Icon aria-hidden="true" className="size-4" />
      {children ?? status}
    </Badge>
  );
}
