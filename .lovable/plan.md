

## Plan: KYC Approval Flow Fix + Website as Home Page

---

### Issue 1: KYC Approval Flow Not Working Properly

**Current Problem Analysis:**
Based on my code review, I found that the KYC approval flow is actually mostly implemented, but there's a key issue:

- In `OnboardingWizard.tsx` (line 238), when users submit their Aadhaar and PAN numbers, the `kyc_status` is set to "pending"
- The `KYCVerificationPage.tsx` already has approve/reject functionality for admins
- However, the current logic requires BOTH Aadhaar and PAN to be verified before showing the approval buttons

**The Real Issue:**
The current implementation checks for `aadhaar_document_url` and `pan_document_url` to show the "Approve" button (lines 368-391, 418-440 in KYCVerificationPage). But when users only fill in the **numbers** (not upload documents), the approval buttons don't appear because there's no document URL.

**Solution:**
Modify the KYC verification page to show approval options when:
1. Aadhaar number OR Aadhaar document is provided
2. PAN number OR PAN document is provided

This allows admins to approve KYC even when users only provide numbers without uploading document images.

---

### Issue 2: Website Should Be Index Page (Home)

**Current State:**
- `/` route = Dashboard (protected, requires login)
- `/website` route = Landing Page (public)

**Required Change:**
- `/` route = Landing Page (public - for visitors)
- `/dashboard` route = Dashboard (protected - after login)
- When logged in, redirect from `/` to `/dashboard`

---

### Technical Implementation Plan

#### Part A: Fix KYC Approval Flow

**File: `src/pages/kyc/KYCVerificationPage.tsx`**

1. Update the Aadhaar approval section (around lines 364-396):
   - Show approval button when `aadhaar_number` exists (not just when document URL exists)
   - Currently: `{selectedKYC.aadhaar_document_url && !selectedKYC.aadhaar_verified && <Button>Approve</Button>}`
   - Change to: `{selectedKYC.aadhaar_number && !selectedKYC.aadhaar_verified && <Button>Approve</Button>}`

2. Update the PAN approval section (around lines 412-444):
   - Show approval button when `pan_number` exists (not just when document URL exists)
   - Currently: `{selectedKYC.pan_document_url && !selectedKYC.pan_verified && <Button>Approve</Button>}`
   - Change to: `{selectedKYC.pan_number && !selectedKYC.pan_verified && <Button>Approve</Button>}`

**File: `src/components/resellers/ResellerDetailDialog.tsx`**

Same changes for the KYC tab in the reseller detail dialog:
1. Show Aadhaar approve button when number exists (not just document)
2. Show PAN approve button when number exists (not just document)

#### Part B: Website as Index Page

**File: `src/App.tsx`**

1. Change the root route `/` from Dashboard to LandingPage
2. Add a new protected route `/dashboard` for the Dashboard component
3. When logged in users visit `/`, redirect them to `/dashboard`
4. Update auth redirect to go to `/dashboard` instead of `/`

**Routes after change:**
```text
/ -> LandingPage (public, redirects to /dashboard if logged in)
/dashboard -> Dashboard (protected)
/auth -> Auth page (redirects to /dashboard if logged in)
/website -> Can be removed or redirect to /
```

**File: `src/pages/Auth.tsx`**

1. Change navigation after login from `navigate("/")` to `navigate("/dashboard")`
2. Change the `useEffect` redirect for logged-in users to `/dashboard`

**File: `src/components/onboarding/OnboardingWizard.tsx`**

1. Change `navigate("/")` to `navigate("/dashboard")` in `handleComplete`

**Other files that may need updates:**
- `src/components/website/WebsiteNavbar.tsx` - Update "Login" link behavior
- Any other navigation references that use `/` for dashboard

---

### Summary of Changes

| File | Change |
|------|--------|
| `src/App.tsx` | Change routes: `/` = LandingPage, `/dashboard` = Dashboard |
| `src/pages/kyc/KYCVerificationPage.tsx` | Show approval buttons when number exists (not just document) |
| `src/components/resellers/ResellerDetailDialog.tsx` | Same KYC approval button fix |
| `src/pages/Auth.tsx` | Redirect to `/dashboard` after login |
| `src/components/onboarding/OnboardingWizard.tsx` | Navigate to `/dashboard` on complete |

---

### Expected Result After Implementation

1. **KYC Flow:**
   - When a reseller fills Aadhaar/PAN numbers in onboarding wizard
   - Their KYC status becomes "pending"
   - Super admins can see the numbers in KYC Verification page
   - Admins can approve/reject/keep pending for each document individually
   - When both are approved, overall KYC status becomes "verified"

2. **Website Home:**
   - Visitors see the beautiful landing page at `/`
   - After login, users are redirected to `/dashboard`
   - All existing functionality remains intact
