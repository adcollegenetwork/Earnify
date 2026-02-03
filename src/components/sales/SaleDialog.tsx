import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { orderSchema, validateForm } from "@/lib/validationSchemas";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { useToast } from "@/hooks/use-toast";
import {
  GraduationCap,
  Loader2,
  ShoppingCart,
  User,
  Phone,
  Mail,
  Tag,
  CreditCard,
  FileText,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Copy,
  Clock,
  AlertCircle,
} from "lucide-react";

interface CourseWithCommission {
  id: string;
  name: string;
  description: string | null;
  price: number;
  sale_price: number | null;
  thumbnail_url: string | null;
  category_id: string | null;
  category_name: string | null;
  commission_type: string | null;
  commission_value: number | null;
}

interface SaleFormData {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  coupon_code: string;
  payment_method: string;
  notes: string;
}

interface CreatedOrder {
  id: string;
  order_number: string;
  final_amount: number;
  payment_status: string;
  order_status: string;
}

interface SaleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: CourseWithCommission | null;
}

const initialSaleForm: SaleFormData = {
  customer_name: "",
  customer_email: "",
  customer_phone: "",
  coupon_code: "",
  payment_method: "upi",
  notes: "",
};

type Step = "details" | "payment" | "confirmation";

export function SaleDialog({ open, onOpenChange, product }: SaleDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>("details");
  const [saleForm, setSaleForm] = useState<SaleFormData>(initialSaleForm);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const calculateCommissionAmount = () => {
    if (!product?.commission_value) return null;
    const salePrice = product.sale_price || product.price;
    if (product.commission_type === "percentage") {
      return (salePrice * product.commission_value) / 100;
    }
    return product.commission_value;
  };

  const getFinalAmount = () => {
    if (!product) return 0;
    const basePrice = product.sale_price || product.price;
    return Math.max(0, basePrice - discountAmount);
  };

  // Validate form before submission
  const validateOrderForm = () => {
    const validation = validateForm(orderSchema, saleForm);
    if (validation.success === true) {
      setFormErrors({});
      return validation.data;
    } else {
      setFormErrors(validation.errors);
      return null;
    }
  };

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: async () => {
      if (!product) throw new Error("No product selected");
      
      // Validate form data
      const validatedData = validateOrderForm();
      if (!validatedData) {
        throw new Error("Please fix the form errors");
      }
      
      const basePrice = product.sale_price || product.price;
      const finalAmount = Math.max(0, basePrice - discountAmount);
      const tempOrderNumber = `TN${Date.now()}`;

      const { data: order, error } = await supabase.from("orders").insert([{
        order_number: tempOrderNumber,
        course_id: product.id,
        reseller_id: user?.id,
        customer_name: validatedData.customer_name,
        customer_email: validatedData.customer_email,
        customer_phone: validatedData.customer_phone || null,
        amount: basePrice,
        discount_amount: discountAmount,
        final_amount: finalAmount,
        payment_method: validatedData.payment_method,
        order_status: "pending",
        payment_status: "pending",
      }]).select().single();

      if (error) throw error;
      return order;
    },
    onSuccess: (order) => {
      setCreatedOrder(order);
      setStep("payment");
      setFormErrors({});
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to create order", 
        description: error.message,
        variant: "destructive"
      });
    },
  });

  // Update payment status mutation
  const updatePaymentMutation = useMutation({
    mutationFn: async (paymentStatus: "completed" | "failed") => {
      if (!createdOrder) throw new Error("No order found");
      
      const orderStatus = paymentStatus === "completed" ? "confirmed" : "cancelled";
      
      const { error } = await supabase
        .from("orders")
        .update({ 
          payment_status: paymentStatus,
          order_status: orderStatus,
        })
        .eq("id", createdOrder.id);

      if (error) throw error;
      return { paymentStatus, orderStatus };
    },
    onSuccess: ({ paymentStatus }) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      if (paymentStatus === "completed") {
        setStep("confirmation");
        toast({ 
          title: "Payment confirmed!", 
          description: "Order has been confirmed and commission will be credited." 
        });
      } else {
        toast({ 
          title: "Payment marked as failed", 
          description: "Order has been cancelled.",
          variant: "destructive"
        });
        handleClose();
      }
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to update payment", 
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const handleApplyCoupon = () => {
    if (saleForm.coupon_code.toUpperCase() === "WELCOME10") {
      const basePrice = product?.sale_price || product?.price || 0;
      setDiscountAmount(basePrice * 0.1);
      toast({ title: "Coupon applied!", description: "10% discount applied" });
    } else if (saleForm.coupon_code.toUpperCase() === "FLAT500") {
      setDiscountAmount(500);
      toast({ title: "Coupon applied!", description: "₹500 discount applied" });
    } else if (saleForm.coupon_code) {
      toast({ title: "Invalid coupon", description: "This coupon code is not valid", variant: "destructive" });
      setDiscountAmount(0);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(() => {
      setStep("details");
      setSaleForm(initialSaleForm);
      setDiscountAmount(0);
      setCreatedOrder(null);
    }, 200);
  };

  const copyOrderNumber = () => {
    if (createdOrder?.order_number) {
      navigator.clipboard.writeText(createdOrder.order_number);
      toast({ title: "Copied!", description: "Order number copied to clipboard" });
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center gap-2 mb-4">
      {["details", "payment", "confirmation"].map((s, i) => (
        <div key={s} className="flex items-center">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
              step === s
                ? "bg-primary text-primary-foreground"
                : i < ["details", "payment", "confirmation"].indexOf(step)
                ? "bg-success text-success-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {i < ["details", "payment", "confirmation"].indexOf(step) ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              i + 1
            )}
          </div>
          {i < 2 && (
            <div
              className={`w-12 h-0.5 ${
                i < ["details", "payment", "confirmation"].indexOf(step)
                  ? "bg-success"
                  : "bg-muted"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );

  const renderDetailsStep = () => (
    <>
      <div className="space-y-4 py-4">
        {/* Product Summary */}
        <div className="p-4 bg-muted/50 rounded-lg border border-border">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <GraduationCap className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-medium">{product?.name}</p>
              <p className="text-sm text-muted-foreground">
                Base Price: {formatCurrency(product?.sale_price || product?.price || 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Customer Details */}
        <div className="space-y-4">
          <h4 className="font-medium flex items-center gap-2">
            <User className="h-4 w-4" />
            Customer Details
          </h4>
          
          <div className="space-y-2">
            <Label htmlFor="customer_name">Customer Name *</Label>
            <Input
              id="customer_name"
              value={saleForm.customer_name}
              onChange={(e) => {
                setSaleForm({ ...saleForm, customer_name: e.target.value });
                if (formErrors.customer_name) setFormErrors(prev => ({ ...prev, customer_name: "" }));
              }}
              placeholder="Enter customer's full name"
              className={formErrors.customer_name ? "border-destructive" : ""}
            />
            {formErrors.customer_name && (
              <p className="text-xs text-destructive">{formErrors.customer_name}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="customer_email" className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5" />
              Email Address *
            </Label>
            <Input
              id="customer_email"
              type="email"
              value={saleForm.customer_email}
              onChange={(e) => {
                setSaleForm({ ...saleForm, customer_email: e.target.value });
                if (formErrors.customer_email) setFormErrors(prev => ({ ...prev, customer_email: "" }));
              }}
              placeholder="customer@example.com"
              className={formErrors.customer_email ? "border-destructive" : ""}
            />
            {formErrors.customer_email && (
              <p className="text-xs text-destructive">{formErrors.customer_email}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="customer_phone" className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5" />
              Mobile Number
            </Label>
            <Input
              id="customer_phone"
              type="tel"
              value={saleForm.customer_phone}
              onChange={(e) => {
                setSaleForm({ ...saleForm, customer_phone: e.target.value });
                if (formErrors.customer_phone) setFormErrors(prev => ({ ...prev, customer_phone: "" }));
              }}
              placeholder="+91 9876543210"
              className={formErrors.customer_phone ? "border-destructive" : ""}
            />
            {formErrors.customer_phone && (
              <p className="text-xs text-destructive">{formErrors.customer_phone}</p>
            )}
          </div>
        </div>

        {/* Coupon Code */}
        <div className="space-y-2">
          <Label htmlFor="coupon_code" className="flex items-center gap-2">
            <Tag className="h-3.5 w-3.5" />
            Coupon Code (Optional)
          </Label>
          <div className="flex gap-2">
            <Input
              id="coupon_code"
              value={saleForm.coupon_code}
              onChange={(e) => setSaleForm({ ...saleForm, coupon_code: e.target.value.toUpperCase() })}
              placeholder="Enter coupon code"
              className="flex-1"
            />
            <Button 
              type="button" 
              variant="outline" 
              onClick={handleApplyCoupon}
              disabled={!saleForm.coupon_code}
            >
              Apply
            </Button>
          </div>
          {discountAmount > 0 && (
            <p className="text-sm text-success">
              Discount applied: {formatCurrency(discountAmount)}
            </p>
          )}
        </div>

        {/* Payment Method */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <CreditCard className="h-3.5 w-3.5" />
            Payment Method
          </Label>
          <Select
            value={saleForm.payment_method}
            onValueChange={(value) => setSaleForm({ ...saleForm, payment_method: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select payment method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="upi">UPI</SelectItem>
              <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
              <SelectItem value="cash">Cash</SelectItem>
              <SelectItem value="card">Credit/Debit Card</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Notes */}
        <div className="space-y-2">
          <Label htmlFor="notes" className="flex items-center gap-2">
            <FileText className="h-3.5 w-3.5" />
            Additional Notes (Optional)
          </Label>
          <Textarea
            id="notes"
            value={saleForm.notes}
            onChange={(e) => setSaleForm({ ...saleForm, notes: e.target.value })}
            placeholder="Any additional information about this sale..."
            rows={2}
          />
        </div>

        {/* Order Summary */}
        <div className="p-4 bg-primary/5 rounded-lg border border-primary/20 space-y-2">
          <h4 className="font-medium">Order Summary</h4>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Product Price</span>
            <span>{formatCurrency(product?.sale_price || product?.price || 0)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-sm text-success">
              <span>Discount</span>
              <span>-{formatCurrency(discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold pt-2 border-t border-border">
            <span>Final Amount</span>
            <span className="text-primary">{formatCurrency(getFinalAmount())}</span>
          </div>
          {product?.commission_value && (
            <div className="flex justify-between text-sm text-success pt-2 border-t border-border">
              <span>Your Commission</span>
              <span className="font-medium">
                {formatCurrency(calculateCommissionAmount() || 0)}
              </span>
            </div>
          )}
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={handleClose}>
          Cancel
        </Button>
        <Button
          onClick={() => createOrderMutation.mutate()}
          disabled={
            !saleForm.customer_name || 
            !saleForm.customer_email || 
            createOrderMutation.isPending
          }
        >
          {createOrderMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Create Order
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </DialogFooter>
    </>
  );

  const renderPaymentStep = () => (
    <>
      <div className="space-y-6 py-4">
        {/* Order Created Success */}
        <div className="p-4 bg-success/10 rounded-lg border border-success/20 text-center">
          <CheckCircle2 className="h-10 w-10 text-success mx-auto mb-2" />
          <p className="font-medium text-success">Order Created Successfully!</p>
          <div className="flex items-center justify-center gap-2 mt-2">
            <span className="text-sm text-muted-foreground">Order Number:</span>
            <Badge variant="outline" className="font-mono">
              {createdOrder?.order_number}
            </Badge>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={copyOrderNumber}>
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Payment Details */}
        <div className="p-4 bg-muted/50 rounded-lg border border-border space-y-3">
          <h4 className="font-medium flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Payment Details
          </h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Amount to Collect</span>
              <span className="font-bold text-lg text-primary">
                {formatCurrency(createdOrder?.final_amount || 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Payment Method</span>
              <span className="capitalize">{saleForm.payment_method.replace("_", " ")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Customer</span>
              <span>{saleForm.customer_name}</span>
            </div>
          </div>
        </div>

        {/* Payment Status */}
        <div className="p-4 bg-warning/10 rounded-lg border border-warning/20">
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-warning mt-0.5" />
            <div>
              <p className="font-medium text-warning">Awaiting Payment</p>
              <p className="text-sm text-muted-foreground mt-1">
                Collect the payment from the customer and confirm once received.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            className="w-full"
            size="lg"
            onClick={() => updatePaymentMutation.mutate("completed")}
            disabled={updatePaymentMutation.isPending}
          >
            {updatePaymentMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Confirm Payment Received
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => updatePaymentMutation.mutate("failed")}
            disabled={updatePaymentMutation.isPending}
          >
            <AlertCircle className="h-4 w-4 mr-2" />
            Payment Failed / Cancel Order
          </Button>
        </div>
      </div>

      <DialogFooter>
        <Button 
          variant="ghost" 
          onClick={() => setStep("details")}
          disabled={updatePaymentMutation.isPending}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Details
        </Button>
      </DialogFooter>
    </>
  );

  const renderConfirmationStep = () => (
    <>
      <div className="space-y-6 py-4 text-center">
        {/* Success Animation */}
        <div className="relative">
          <div className="w-20 h-20 rounded-full bg-success/10 mx-auto flex items-center justify-center">
            <CheckCircle2 className="h-10 w-10 text-success" />
          </div>
        </div>

        <div>
          <h3 className="text-xl font-bold text-success">Sale Completed!</h3>
          <p className="text-muted-foreground mt-1">
            The order has been confirmed and commission has been recorded.
          </p>
        </div>

        {/* Order Summary */}
        <div className="p-4 bg-muted/50 rounded-lg border border-border text-left space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Order Number</span>
            <Badge variant="outline" className="font-mono">{createdOrder?.order_number}</Badge>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Product</span>
            <span className="font-medium">{product?.name}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Customer</span>
            <span>{saleForm.customer_name}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Amount Collected</span>
            <span className="font-bold text-primary">
              {formatCurrency(createdOrder?.final_amount || 0)}
            </span>
          </div>
          {product?.commission_value && (
            <div className="flex justify-between text-sm pt-2 border-t border-border">
              <span className="text-muted-foreground">Your Commission</span>
              <span className="font-bold text-success">
                {formatCurrency(calculateCommissionAmount() || 0)}
              </span>
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Commission will be credited to your wallet after the hold period.
        </p>
      </div>

      <DialogFooter className="sm:justify-center">
        <Button onClick={handleClose}>
          Done
        </Button>
        <Button 
          variant="outline" 
          onClick={() => {
            setStep("details");
            setSaleForm(initialSaleForm);
            setDiscountAmount(0);
            setCreatedOrder(null);
          }}
        >
          Sell Another Product
        </Button>
      </DialogFooter>
    </>
  );

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary" />
            {step === "details" && "Create Sale"}
            {step === "payment" && "Confirm Payment"}
            {step === "confirmation" && "Order Complete"}
          </DialogTitle>
          {step === "details" && (
            <DialogDescription>
              Enter customer details to create a new sale for{" "}
              <span className="font-medium text-foreground">{product?.name}</span>
            </DialogDescription>
          )}
        </DialogHeader>

        {renderStepIndicator()}

        {step === "details" && renderDetailsStep()}
        {step === "payment" && renderPaymentStep()}
        {step === "confirmation" && renderConfirmationStep()}
      </DialogContent>
    </Dialog>
  );
}
