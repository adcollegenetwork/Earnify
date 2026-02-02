import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  ShoppingCart, 
  Wallet, 
  FileCheck, 
  Clock, 
  Package, 
  Users,
  BarChart3,
  Settings,
  Link2
} from "lucide-react";

interface QuickActionProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  onClick: () => void;
  variant?: "default" | "outline";
}

function QuickActionButton({ icon, label, description, onClick, variant = "outline" }: QuickActionProps) {
  return (
    <Button
      variant={variant}
      className="h-auto flex-col items-start gap-2 p-4 w-full hover:bg-accent/50 transition-all"
      onClick={onClick}
    >
      <div className="flex items-center gap-2 w-full">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="text-left flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{label}</p>
          <p className="text-xs text-muted-foreground truncate">{description}</p>
        </div>
      </div>
    </Button>
  );
}

export function QuickActions() {
  const navigate = useNavigate();
  const { isAdmin, isReseller } = useAuth();

  const resellerActions: QuickActionProps[] = [
    {
      icon: <ShoppingCart className="h-4 w-4 text-primary" />,
      label: "Quick Sale",
      description: "Create a new sale order",
      onClick: () => navigate("/orders/my-sales"),
    },
    {
      icon: <Link2 className="h-4 w-4 text-primary" />,
      label: "My Referrals",
      description: "Track your referral earnings",
      onClick: () => navigate("/profile?tab=referrals"),
    },
    {
      icon: <Wallet className="h-4 w-4 text-primary" />,
      label: "Request Payout",
      description: "Withdraw your earnings",
      onClick: () => navigate("/payouts"),
    },
    {
      icon: <Package className="h-4 w-4 text-primary" />,
      label: "Browse Products",
      description: "View available courses",
      onClick: () => navigate("/products"),
    },
    {
      icon: <FileCheck className="h-4 w-4 text-primary" />,
      label: "Complete KYC",
      description: "Verify your documents",
      onClick: () => navigate("/kyc-verification"),
    },
  ];

  const adminActions: QuickActionProps[] = [
    {
      icon: <Clock className="h-4 w-4 text-primary" />,
      label: "Pending KYC",
      description: "Review pending verifications",
      onClick: () => navigate("/kyc-verification"),
    },
    {
      icon: <ShoppingCart className="h-4 w-4 text-primary" />,
      label: "Pending Orders",
      description: "Process new orders",
      onClick: () => navigate("/orders"),
    },
    {
      icon: <Users className="h-4 w-4 text-primary" />,
      label: "Manage Resellers",
      description: "View all resellers",
      onClick: () => navigate("/users/resellers"),
    },
    {
      icon: <BarChart3 className="h-4 w-4 text-primary" />,
      label: "View Reports",
      description: "Analytics & insights",
      onClick: () => navigate("/reports"),
    },
  ];

  const actions = isReseller ? resellerActions : adminActions;

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {actions.map((action, index) => (
          <QuickActionButton key={index} {...action} />
        ))}
      </CardContent>
    </Card>
  );
}
