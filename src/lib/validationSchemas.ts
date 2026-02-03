import { z } from "zod";

// Email validation
export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .email("Invalid email format")
  .max(255, "Email must be less than 255 characters");

// Phone validation (Indian format)
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91[\-\s]?)?[6-9]\d{9}$/, "Invalid phone number format")
  .or(z.literal(""))
  .optional();

// PAN validation
export const panSchema = z
  .string()
  .trim()
  .regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, "Invalid PAN format (e.g., ABCDE1234F)")
  .transform(val => val.toUpperCase());

// Aadhaar validation
export const aadhaarSchema = z
  .string()
  .trim()
  .transform(val => val.replace(/\s/g, ""))
  .refine(val => /^\d{12}$/.test(val), "Aadhaar must be 12 digits");

// IFSC validation
export const ifscSchema = z
  .string()
  .trim()
  .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC code format")
  .transform(val => val.toUpperCase());

// Account number validation
export const accountNumberSchema = z
  .string()
  .trim()
  .min(9, "Account number must be at least 9 digits")
  .max(18, "Account number must be less than 18 digits")
  .regex(/^\d+$/, "Account number must contain only digits");

// UPI ID validation
export const upiIdSchema = z
  .string()
  .trim()
  .min(3, "UPI ID is required")
  .regex(/^[\w.-]+@[\w]+$/, "Invalid UPI ID format (e.g., name@upi)");

// Order creation schema
export const orderSchema = z.object({
  customer_name: z
    .string()
    .trim()
    .min(1, "Customer name is required")
    .max(100, "Name must be less than 100 characters"),
  customer_email: emailSchema,
  customer_phone: phoneSchema,
  coupon_code: z.string().max(50, "Coupon code too long").optional(),
  payment_method: z.enum(["upi", "bank_transfer", "cash", "card", "other"]),
  notes: z.string().max(500, "Notes must be less than 500 characters").optional(),
});

export type OrderFormData = z.infer<typeof orderSchema>;

// Payout request schema
export const payoutRequestSchema = z.object({
  amount: z
    .number()
    .positive("Amount must be positive")
    .max(1000000, "Amount cannot exceed ₹10,00,000"),
  payment_method: z.enum(["bank", "upi"]),
  upi_id: upiIdSchema.optional(),
  bank_account_id: z.string().uuid("Invalid bank account").optional(),
}).refine(
  (data) => {
    if (data.payment_method === "upi") {
      return !!data.upi_id;
    }
    if (data.payment_method === "bank") {
      return !!data.bank_account_id;
    }
    return true;
  },
  {
    message: "Payment details are required for selected method",
    path: ["payment_method"],
  }
);

export type PayoutRequestFormData = z.infer<typeof payoutRequestSchema>;

// Profile update schema
export const profileUpdateSchema = z.object({
  phone: phoneSchema,
  region: z.string().min(1, "Region is required").max(50),
});

// Bank account schema
export const bankAccountSchema = z.object({
  account_holder_name: z
    .string()
    .trim()
    .min(1, "Account holder name is required")
    .max(100, "Name must be less than 100 characters"),
  account_number: accountNumberSchema,
  confirm_account_number: z.string(),
  ifsc_code: ifscSchema,
  bank_name: z.string().max(100).optional(),
}).refine(
  (data) => data.account_number === data.confirm_account_number,
  {
    message: "Account numbers do not match",
    path: ["confirm_account_number"],
  }
);

export type BankAccountFormData = z.infer<typeof bankAccountSchema>;

// KYC schema
export const kycSchema = z.object({
  pan_number: panSchema,
  aadhaar_number: aadhaarSchema,
});

export type KYCFormData = z.infer<typeof kycSchema>;

// Validation result types
export type ValidationSuccess<T> = { success: true; data: T };
export type ValidationError = { success: false; errors: Record<string, string> };
export type ValidationResult<T> = ValidationSuccess<T> | ValidationError;

// Validation helper function
export function validateForm<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): ValidationResult<T> {
  const result = schema.safeParse(data);
  
  if (result.success) {
    return { success: true, data: result.data };
  }
  
  const errors: Record<string, string> = {};
  result.error.errors.forEach((err) => {
    const path = err.path.join(".");
    if (!errors[path]) {
      errors[path] = err.message;
    }
  });
  
  return { success: false, errors };
}
