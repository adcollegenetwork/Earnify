import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { TabsContent } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  ShieldCheck,
  Download,
  Trash2,
  Mail,
  Share2,
  Loader2,
} from "lucide-react";

export function PrivacyTab() {
  const { user } = useAuth();
  const [isExporting, setIsExporting] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(true);
  const [analyticsConsent, setAnalyticsConsent] = useState(true);
  const [thirdPartySharing, setThirdPartySharing] = useState(false);

  const handleExportData = async () => {
    setIsExporting(true);
    
    // Simulate export - in production, call an edge function
    setTimeout(() => {
      setIsExporting(false);
      toast.success("Data export initiated. You'll receive an email with the download link.");
    }, 2000);
  };

  const handleDeleteAccount = async () => {
    toast.info("Account deletion request submitted. Our team will contact you shortly.");
  };

  return (
    <TabsContent value="privacy" className="space-y-6 animate-fade-in">
      {/* Data Export */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5 text-primary" />
            Export Your Data
          </CardTitle>
          <CardDescription>
            Download a copy of all your personal data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            You can request a copy of your personal data including your profile information,
            orders, commissions, and other data associated with your account.
          </p>
          <Button
            variant="outline"
            onClick={handleExportData}
            disabled={isExporting}
            className="transition-all hover:scale-105"
          >
            {isExporting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Preparing Export...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Request Data Export
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Marketing Preferences */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            Marketing Preferences
          </CardTitle>
          <CardDescription>
            Control how we communicate with you
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">Marketing Emails</p>
              <p className="text-sm text-muted-foreground">
                Receive emails about new products, offers, and promotions
              </p>
            </div>
            <Switch
              checked={marketingConsent}
              onCheckedChange={(checked) => {
                setMarketingConsent(checked);
                toast.success(checked ? "Marketing emails enabled" : "Marketing emails disabled");
              }}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">Analytics & Improvement</p>
              <p className="text-sm text-muted-foreground">
                Help us improve by sharing anonymous usage data
              </p>
            </div>
            <Switch
              checked={analyticsConsent}
              onCheckedChange={(checked) => {
                setAnalyticsConsent(checked);
                toast.success(checked ? "Analytics enabled" : "Analytics disabled");
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Third Party Sharing */}
      <Card className="card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5 text-primary" />
            Data Sharing
          </CardTitle>
          <CardDescription>
            Control how your data is shared with third parties
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">Third-Party Data Sharing</p>
              <p className="text-sm text-muted-foreground">
                Allow sharing of aggregated data with partners for analytics
              </p>
            </div>
            <Switch
              checked={thirdPartySharing}
              onCheckedChange={(checked) => {
                setThirdPartySharing(checked);
                toast.success(checked ? "Data sharing enabled" : "Data sharing disabled");
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Delete Account */}
      <Card className="border-destructive/20 card-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <Trash2 className="h-5 w-5" />
            Delete Account
          </CardTitle>
          <CardDescription>
            Permanently delete your account and all associated data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 rounded-lg bg-destructive/5 border border-destructive/20">
            <p className="text-sm text-destructive">
              <strong>Warning:</strong> This action is irreversible. All your data including
              orders, commissions, and account information will be permanently deleted.
            </p>
          </div>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="transition-all hover:scale-105">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete My Account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete your account
                  and remove all your data from our servers.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDeleteAccount}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Yes, delete my account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
