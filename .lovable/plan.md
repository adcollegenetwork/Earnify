
# Fix Plan: Quick Actions KYC Route & Settings Page Reorganization

## Problem Summary

| Issue | Current State | Required Fix |
|-------|---------------|--------------|
| Pending KYC route | Navigates to `/kyc/verification` | Should be `/kyc-verification` |
| General Settings tab | Present in Settings | Remove it |
| Branding tab position | Last tab (admin only) | Make it first tab |
| Settings Information | At bottom of page | Move above tabs |

---

## Implementation Details

### 1. Fix "Pending KYC" Quick Action Route

**File:** `src/components/dashboard/QuickActions.tsx`

Update the admin action for "Pending KYC" to use correct route:

```typescript
// Line 80 - Change from:
onClick: () => navigate("/kyc/verification"),

// To:
onClick: () => navigate("/kyc-verification"),
```

Also fix the reseller "Complete KYC" action (line 71):
```typescript
// From:
onClick: () => navigate("/kyc/verification"),

// To:
onClick: () => navigate("/kyc-verification"),
```

---

### 2. Reorganize Settings Page

**File:** `src/pages/settings/SettingsPage.tsx`

#### Changes:

**A. Move Settings Information above Tabs**
- Move the "Settings Information" Card from bottom (lines 836-849) to appear right after the page title and before the Tabs component

**B. Remove General Tab**
- Remove `<TabsTrigger value="general">General</TabsTrigger>` (line 705)
- Remove the entire `<TabsContent value="general">...</TabsContent>` section (lines 725-769)

**C. Reorder Tabs - Branding First (for Admin)**
- Change `defaultValue="general"` to `defaultValue="branding"` for admin, `defaultValue="payout"` for non-admin
- Reorder TabsTrigger elements:
  1. Branding (admin only)
  2. Payout
  3. Notifications
  4. Appearance
  5. Security
  6. Privacy

---

## New Tab Order (Admin View)

```text
[ Branding ] [ Payout ] [ Notifications ] [ Appearance ] [ Security ] [ Privacy ]
```

## New Tab Order (Reseller View)

```text
[ Payout ] [ Notifications ] [ Appearance ] [ Security ] [ Privacy ]
```

---

## Files to Modify

| File | Changes |
|------|---------|
| `src/components/dashboard/QuickActions.tsx` | Fix KYC navigation routes |
| `src/pages/settings/SettingsPage.tsx` | Remove General tab, reorder tabs, move info card |

---

## Visual Result

**Settings Page Layout After Changes:**

```text
+------------------------------------------+
|  Settings                    [Save]      |
+------------------------------------------+
|  ℹ️ Settings Information                 |
|  These settings affect system-wide...    |
+------------------------------------------+
|  [Branding] [Payout] [Notifications]...  |
+------------------------------------------+
|                                          |
|  Tab Content Area                        |
|                                          |
+------------------------------------------+
```
