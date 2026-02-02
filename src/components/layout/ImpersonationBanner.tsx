import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { ArrowLeft, User, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export function ImpersonationBanner() {
  const { isImpersonating, impersonatedUserName, stopImpersonating } = useAuth();

  if (!isImpersonating) {
    return null;
  }

  const handleReturnToAdmin = async () => {
    try {
      await stopImpersonating();
      toast.success("Returned to admin account");
      // Refresh the page to ensure clean state
      window.location.href = "/";
    } catch (error) {
      toast.error("Failed to return to admin account");
    }
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-warning text-warning-foreground px-4 py-2">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-4 w-4" />
          <span className="text-sm font-medium">
            You are currently viewing as{" "}
            <span className="font-bold">{impersonatedUserName}</span>
          </span>
          <User className="h-4 w-4" />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleReturnToAdmin}
          className="bg-background text-foreground hover:bg-background/90"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Return to Admin Panel
        </Button>
      </div>
    </div>
  );
}
