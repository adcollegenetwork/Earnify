

# Plan: Dashboard Animations, Sidebar Fixes & Dynamic Badges

## Problem Summary

| Issue | Current State | Required Fix |
|-------|---------------|--------------|
| Dashboard Cards | Static appearance | Add staggered animations and gradient accents |
| Navigation Bar | Scrolls with page | Should be fixed/sticky when scrolling |
| Orders Badge | Shows unread count | Already correct (shows new orders only) |
| Users/Resellers Badge | Not present | Show count of new resellers (unread) |
| KYC Verification Badge | Not present | Show count of pending KYC documents |
| Commissions Badge | Not present | Show count of pending payout requests |

---

## Solution Overview

### 1. Dashboard Card Enhancements
- Add staggered fade-in animations to KPI cards
- Apply gradient accents and hover effects
- Enhance visual hierarchy with subtle shadows

### 2. Fix Sticky Navigation
- The header is already `sticky top-0` in AppLayout
- The sidebar itself needs to ensure it doesn't affect scrolling

### 3. Dynamic Badge System for Sidebar
Create a new hook to fetch all admin notification counts:
- **Orders**: Already implemented (unread orders count) 
- **Resellers**: New resellers with `admin_read_at = null`
- **KYC**: Pending KYC verifications with `status = 'pending'` and `admin_read_at = null`
- **Payouts/Commissions**: Pending payout requests with `status = 'pending'`

---

## Technical Implementation

### 1. New Hook: `useAdminBadges.ts`

```typescript
// Centralized hook for all admin sidebar badges
export function useAdminBadges() {
  // Fetch unread orders count (already exists)
  // Fetch new resellers count (admin_read_at = null)
  // Fetch pending KYC count (status = 'pending')
  // Fetch pending payout requests count (status = 'pending')
}
```

**Database Queries:**
```sql
-- New Resellers (unread)
SELECT COUNT(*) FROM reseller_details WHERE admin_read_at IS NULL

-- Pending KYC Documents  
SELECT COUNT(*) FROM kyc_verifications WHERE status = 'pending' AND admin_read_at IS NULL

-- Pending Payout Requests
SELECT COUNT(*) FROM payout_requests WHERE status = 'pending'
```

### 2. Enhanced KPI Card with Staggered Animation

Add new prop for animation delay and gradient accent:

```typescript
// KPICard with animation
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: index * 0.1, duration: 0.4 }}
  className="kpi-card relative overflow-hidden group"
>
  {/* Gradient accent line at top */}
  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-primary/70 to-transparent" />
  
  {/* Card content with hover effects */}
</motion.div>
```

### 3. Sidebar Badge Updates

**Navigation Items with Badges:**
```typescript
const adminNav = [
  // ...
  { 
    title: "Users", 
    icon: Users,
    items: [
      { title: "Resellers", url: "/users/resellers", badge: "resellers" },
      { title: "KYC Verification", url: "/kyc-verification", badge: "kyc" },
    ]
  },
  { title: "Orders", url: "/orders", badge: "orders" },
  { 
    title: "Payouts", 
    icon: CreditCard,
    items: [
      { title: "Payout Requests", url: "/payouts", badge: "payouts" },
      // ...
    ]
  },
];
```

---

## Files to Create/Modify

| File | Changes |
|------|---------|
| `src/hooks/useAdminBadges.ts` | New hook - centralized badge counts for admin |
| `src/components/dashboard/KPICard.tsx` | Add staggered animation and gradient accent |
| `src/pages/Dashboard.tsx` | Pass animation delay index to KPI cards |
| `src/components/layout/AppSidebar.tsx` | Use new badge hook, add badges to Users/KYC/Payouts |

---

## Visual Changes

### KPI Cards Animation
```text
Before: All cards appear instantly
After:  Cards animate in sequence with 0.1s delay each

Card 1 → (0ms)   ┌──────────┐
Card 2 → (100ms) │ fade-in  │
Card 3 → (200ms) │ + slide  │  
Card 4 → (300ms) └──────────┘

Each card has:
- Gradient accent line at top (red → transparent)
- Subtle hover glow effect
- Scale animation on hover
```

### Sidebar Badges Preview
```text
Navigation Menu:
├── 📊 Dashboard
├── 👥 Users
│   ├── Resellers        [2] ← New unread resellers
│   └── KYC Verification [3] ← Pending KYC documents
├── 📦 Products
├── 🛒 Orders            [5] ← Unread new orders
├── 💳 Commissions
├── 💰 Payouts
│   ├── Payout Requests  [4] ← Pending payout requests
│   └── Transactions
```

---

## Badge Logic Summary

| Badge | Table | Condition | When to Clear |
|-------|-------|-----------|---------------|
| Orders | orders | `admin_read_at IS NULL` | When admin views order |
| Resellers | reseller_details | `admin_read_at IS NULL` | When admin views reseller |
| KYC | kyc_verifications | `status = 'pending' AND admin_read_at IS NULL` | When admin reviews document |
| Payouts | payout_requests | `status = 'pending'` | When admin processes request |

---

## CSS Animation Additions

```css
/* Staggered card animation */
@keyframes cardSlideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-card-1 { animation: cardSlideUp 0.4s ease-out 0ms forwards; }
.animate-card-2 { animation: cardSlideUp 0.4s ease-out 100ms forwards; }
.animate-card-3 { animation: cardSlideUp 0.4s ease-out 200ms forwards; }
.animate-card-4 { animation: cardSlideUp 0.4s ease-out 300ms forwards; }
```

---

## Expected Result

After implementation:
1. Dashboard KPI cards animate in with staggered timing (100ms apart)
2. Each card has a gradient accent line and hover effects
3. Sidebar shows dynamic badges for:
   - New resellers count
   - Pending KYC documents count
   - Unread orders count (already working)
   - Pending payout requests count
4. Badges pulse/animate to draw attention
5. Navigation remains properly sticky (verify existing implementation)

