import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  User,
  FileText,
  Building,
  CheckCircle,
  ChevronRight,
  ChevronLeft,
  Upload,
  Phone,
  MapPin,
  CreditCard,
  Loader2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface OnboardingStep {
  id: number;
  title: string;
  description: string;
  icon: React.ElementType;
  completed: boolean;
}

const ONBOARDING_COMPLETE_KEY = "onboarding_complete";

export function OnboardingWizard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, profile, isReseller } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form data
  const [profileData, setProfileData] = useState({
    phone: "",
    region: "",
  });
  const [kycData, setKycData] = useState({
    pan_number: "",
    aadhaar_number: "",
  });
  const [bankData, setBankData] = useState({
    account_holder_name: "",
    account_number: "",
    confirm_account_number: "",
    ifsc_code: "",
    bank_name: "",
  });

  // Fetch current completion status
  const { data: resellerDetails } = useQuery({
    queryKey: ["reseller-details", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("reseller_details")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user && isReseller,
  });

  const { data: bankAccounts } = useQuery({
    queryKey: ["bank-accounts", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("bank_accounts")
        .select("*")
        .eq("user_id", user.id);
      if (error) throw error;
      return data;
    },
    enabled: !!user && isReseller,
  });

  // Check if onboarding should be shown
  useEffect(() => {
    if (!user || !isReseller) return;
    
    const onboardingComplete = localStorage.getItem(`${ONBOARDING_COMPLETE_KEY}_${user.id}`);
    if (onboardingComplete === "true") return;
    
    // Check completion status
    const profileComplete = profile?.phone;
    const kycStarted = resellerDetails?.pan_number || resellerDetails?.aadhaar_number;
    const bankAdded = bankAccounts && bankAccounts.length > 0;
    
    // Show wizard if any step is incomplete
    if (!profileComplete || !kycStarted || !bankAdded) {
      setIsOpen(true);
    }
  }, [user, isReseller, profile, resellerDetails, bankAccounts]);

  // Pre-fill form data
  useEffect(() => {
    if (profile) {
      setProfileData(prev => ({
        ...prev,
        phone: profile.phone || "",
      }));
    }
    if (resellerDetails) {
      setProfileData(prev => ({
        ...prev,
        region: resellerDetails.region || "",
      }));
      setKycData({
        pan_number: resellerDetails.pan_number || "",
        aadhaar_number: resellerDetails.aadhaar_number || "",
      });
    }
    if (bankAccounts && bankAccounts.length > 0) {
      const primaryBank = bankAccounts.find(b => b.is_primary) || bankAccounts[0];
      setBankData({
        account_holder_name: primaryBank.account_holder_name || "",
        account_number: primaryBank.account_number || "",
        confirm_account_number: primaryBank.account_number || "",
        ifsc_code: primaryBank.ifsc_code || "",
        bank_name: primaryBank.bank_name || "",
      });
    }
  }, [profile, resellerDetails, bankAccounts]);

  const steps: OnboardingStep[] = [
    {
      id: 0,
      title: "Profile Setup",
      description: "Complete your profile information",
      icon: User,
      completed: !!(profile?.phone && resellerDetails?.region),
    },
    {
      id: 1,
      title: "KYC Documents",
      description: "Upload your identity documents",
      icon: FileText,
      completed: !!(resellerDetails?.pan_number && resellerDetails?.aadhaar_number),
    },
    {
      id: 2,
      title: "Bank Account",
      description: "Add your bank details for payouts",
      icon: Building,
      completed: !!(bankAccounts && bankAccounts.length > 0),
    },
  ];

  const progress = ((steps.filter(s => s.completed).length) / steps.length) * 100;

  const handleProfileSubmit = async () => {
    if (!user) return;
    setIsSubmitting(true);
    
    try {
      // Update profile
      if (profileData.phone) {
        await supabase
          .from("profiles")
          .update({ phone: profileData.phone })
          .eq("user_id", user.id);
      }
      
      // Update reseller details
      if (profileData.region) {
        await supabase
          .from("reseller_details")
          .update({ region: profileData.region })
          .eq("user_id", user.id);
      }
      
      queryClient.invalidateQueries({ queryKey: ["reseller-details"] });
      toast.success("Profile updated successfully");
      setCurrentStep(1);
    } catch (error: any) {
      toast.error(error.message || "Failed to update profile");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKYCSubmit = async () => {
    if (!user) return;
    setIsSubmitting(true);
    
    try {
      // Validate PAN format (basic)
      if (kycData.pan_number && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(kycData.pan_number.toUpperCase())) {
        toast.error("Invalid PAN format. Expected: ABCDE1234F");
        setIsSubmitting(false);
        return;
      }
      
      // Validate Aadhaar format (basic - 12 digits)
      if (kycData.aadhaar_number && !/^\d{12}$/.test(kycData.aadhaar_number.replace(/\s/g, ""))) {
        toast.error("Invalid Aadhaar format. Must be 12 digits");
        setIsSubmitting(false);
        return;
      }
      
      await supabase
        .from("reseller_details")
        .update({
          pan_number: kycData.pan_number.toUpperCase(),
          aadhaar_number: kycData.aadhaar_number.replace(/\s/g, ""),
          kyc_status: "pending",
        })
        .eq("user_id", user.id);
      
      queryClient.invalidateQueries({ queryKey: ["reseller-details"] });
      toast.success("KYC documents submitted for verification");
      setCurrentStep(2);
    } catch (error: any) {
      toast.error(error.message || "Failed to submit KYC");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBankSubmit = async () => {
    if (!user) return;
    setIsSubmitting(true);
    
    try {
      // Validate account numbers match
      if (bankData.account_number !== bankData.confirm_account_number) {
        toast.error("Account numbers do not match");
        setIsSubmitting(false);
        return;
      }
      
      // Validate IFSC (basic)
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bankData.ifsc_code.toUpperCase())) {
        toast.error("Invalid IFSC code format");
        setIsSubmitting(false);
        return;
      }
      
      // Check if bank account already exists
      const existingBank = bankAccounts?.find(
        b => b.account_number === bankData.account_number && b.ifsc_code === bankData.ifsc_code.toUpperCase()
      );
      
      if (!existingBank) {
        await supabase.from("bank_accounts").insert({
          user_id: user.id,
          account_holder_name: bankData.account_holder_name,
          account_number: bankData.account_number,
          ifsc_code: bankData.ifsc_code.toUpperCase(),
          bank_name: bankData.bank_name,
          is_primary: true,
        });
      }
      
      queryClient.invalidateQueries({ queryKey: ["bank-accounts"] });
      toast.success("Bank account added successfully");
      handleComplete();
    } catch (error: any) {
      toast.error(error.message || "Failed to add bank account");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = () => {
    if (user) {
      localStorage.setItem(`${ONBOARDING_COMPLETE_KEY}_${user.id}`, "true");
    }
    setIsOpen(false);
    toast.success("🎉 Onboarding complete! Welcome to Technosters Partner Portal");
    navigate("/dashboard");
  };

  const handleSkip = () => {
    if (user) {
      localStorage.setItem(`${ONBOARDING_COMPLETE_KEY}_${user.id}`, "true");
    }
    setIsOpen(false);
  };

  const regions = [
    "North India",
    "South India",
    "East India",
    "West India",
    "Central India",
    "Northeast India",
  ];

  if (!isReseller) return null;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Welcome to Technosters Partner Portal
          </DialogTitle>
          <DialogDescription>
            Complete these steps to start earning commissions
          </DialogDescription>
        </DialogHeader>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-medium">{Math.round(progress)}% Complete</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Step Indicators */}
        <div className="flex justify-between mb-6">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = currentStep === index;
            const isPast = currentStep > index;
            
            return (
              <div
                key={step.id}
                className={cn(
                  "flex flex-col items-center gap-2 flex-1",
                  isActive && "text-primary",
                  isPast && "text-success",
                  !isActive && !isPast && "text-muted-foreground"
                )}
              >
                <div
                  className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all",
                    isActive && "border-primary bg-primary/10",
                    isPast && "border-success bg-success/10",
                    step.completed && "border-success bg-success/10",
                    !isActive && !isPast && !step.completed && "border-muted"
                  )}
                >
                  {step.completed ? (
                    <CheckCircle className="h-5 w-5 text-success" />
                  ) : (
                    <Icon className="h-5 w-5" />
                  )}
                </div>
                <div className="text-center hidden sm:block">
                  <p className="text-xs font-medium">{step.title}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Step Content */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {(() => {
                const Icon = steps[currentStep].icon;
                return <Icon className="h-5 w-5" />;
              })()}
              {steps[currentStep].title}
            </CardTitle>
            <CardDescription>{steps[currentStep].description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {currentStep === 0 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="phone"
                      placeholder="Enter your phone number"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      className="pl-9"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="region">Region *</Label>
                  <Select
                    value={profileData.region}
                    onValueChange={(value) => setProfileData({ ...profileData, region: value })}
                  >
                    <SelectTrigger>
                      <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
                      <SelectValue placeholder="Select your region" />
                    </SelectTrigger>
                    <SelectContent>
                      {regions.map((region) => (
                        <SelectItem key={region} value={region}>
                          {region}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {currentStep === 1 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="pan">PAN Card Number *</Label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="pan"
                      placeholder="ABCDE1234F"
                      value={kycData.pan_number}
                      onChange={(e) => setKycData({ ...kycData, pan_number: e.target.value.toUpperCase() })}
                      className="pl-9 uppercase"
                      maxLength={10}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Format: 5 letters, 4 numbers, 1 letter</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="aadhaar">Aadhaar Number *</Label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="aadhaar"
                      placeholder="1234 5678 9012"
                      value={kycData.aadhaar_number}
                      onChange={(e) => setKycData({ ...kycData, aadhaar_number: e.target.value })}
                      className="pl-9"
                      maxLength={14}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">12-digit Aadhaar number</p>
                </div>
                <div className="p-3 bg-muted/50 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    💡 You can upload your documents later from the KYC Verification page for faster approval.
                  </p>
                </div>
              </>
            )}

            {currentStep === 2 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="holder_name">Account Holder Name *</Label>
                  <Input
                    id="holder_name"
                    placeholder="As per bank records"
                    value={bankData.account_holder_name}
                    onChange={(e) => setBankData({ ...bankData, account_holder_name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="account_number">Account Number *</Label>
                    <Input
                      id="account_number"
                      placeholder="Enter account number"
                      value={bankData.account_number}
                      onChange={(e) => setBankData({ ...bankData, account_number: e.target.value })}
                      type="password"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm_account">Confirm Account Number *</Label>
                    <Input
                      id="confirm_account"
                      placeholder="Re-enter account number"
                      value={bankData.confirm_account_number}
                      onChange={(e) => setBankData({ ...bankData, confirm_account_number: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="ifsc">IFSC Code *</Label>
                    <Input
                      id="ifsc"
                      placeholder="SBIN0001234"
                      value={bankData.ifsc_code}
                      onChange={(e) => setBankData({ ...bankData, ifsc_code: e.target.value.toUpperCase() })}
                      className="uppercase"
                      maxLength={11}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bank_name">Bank Name</Label>
                    <Input
                      id="bank_name"
                      placeholder="e.g. State Bank of India"
                      value={bankData.bank_name}
                      onChange={(e) => setBankData({ ...bankData, bank_name: e.target.value })}
                    />
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Navigation Buttons */}
        <div className="flex justify-between pt-4">
          <div>
            {currentStep > 0 ? (
              <Button variant="outline" onClick={() => setCurrentStep(currentStep - 1)}>
                <ChevronLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
            ) : (
              <Button variant="ghost" onClick={handleSkip}>
                Skip for now
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            {currentStep === 0 && (
              <Button onClick={handleProfileSubmit} disabled={isSubmitting || !profileData.phone || !profileData.region}>
                {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Continue
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
            {currentStep === 1 && (
              <Button onClick={handleKYCSubmit} disabled={isSubmitting || !kycData.pan_number || !kycData.aadhaar_number}>
                {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Continue
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
            {currentStep === 2 && (
              <Button 
                onClick={handleBankSubmit} 
                disabled={isSubmitting || !bankData.account_holder_name || !bankData.account_number || !bankData.confirm_account_number || !bankData.ifsc_code}
              >
                {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Complete Setup
                <CheckCircle className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
