
# Fix: KYC Status Sync - Profile Page Not Showing Approved Status

## Problem Analysis

The KYC status is stored in two places but only one is being updated during approval:

| Table | Current Behavior |
|-------|------------------|
| `reseller_details.kyc_status` | ✅ Updated when Super Admin approves |
| `profiles.kyc_status` | ❌ Stays "pending" (not synced) |

The Profile page displays status from `profiles.kyc_status`, which is never updated when Super Admin approves KYC.

**Database Evidence:**
- 3 users found where `profiles.kyc_status = 'pending'` but `reseller_details.kyc_status = 'verified'`

---

## Solution

### Option 1: Create Reverse Sync Trigger (Recommended)
Add a database trigger that syncs KYC status FROM `reseller_details` TO `profiles` when status changes.

### Option 2: Update Both Tables in Code
Modify the `KYCVerificationPage.tsx` mutation to update both tables when approving/rejecting KYC.

**We'll implement Option 2** (code-based sync) because:
- It's simpler and doesn't require database migrations
- Ensures immediate consistency
- We also need to fix existing out-of-sync records

---

## Implementation Steps

### Step 1: Fix KYC Approval Mutation
Modify `src/pages/kyc/KYCVerificationPage.tsx` to update `profiles.kyc_status` when approving KYC:

```typescript
// In approveMutation - after updating reseller_details
if (newAadhaar && newPan) {
  updates.kyc_status = "verified";
  
  // Also sync to profiles table
  await supabase
    .from("profiles")
    .update({ kyc_status: "verified" })
    .eq("user_id", userId);
}
```

### Step 2: Fix KYC Rejection Mutation
Modify rejection to also update `profiles.kyc_status`:

```typescript
// In rejectMutation - after updating reseller_details
await supabase
  .from("profiles")
  .update({ kyc_status: "rejected" })
  .eq("user_id", userId);
```

### Step 3: Fix Existing Out-of-Sync Records
Run a one-time sync to fix the 3+ users with mismatched status:

```sql
UPDATE profiles p
SET kyc_status = rd.kyc_status
FROM reseller_details rd
WHERE p.user_id = rd.user_id
AND p.kyc_status != rd.kyc_status;
```

---

## Files to Modify

| File | Changes |
|------|---------|
| `src/pages/kyc/KYCVerificationPage.tsx` | Add profile sync in approve/reject mutations |

## Database Fix
- Sync existing mismatched records via migration

---

## Result

After implementation:
- When Super Admin approves KYC → both `reseller_details` AND `profiles` are updated
- Profile page will correctly show "Verified" status
- Existing out-of-sync users will be fixed
