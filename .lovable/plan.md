

# Comprehensive Plan: Badge System Fix + Enhanced Popup Notification System

## Overview

इस plan में दो main features को address किया जाएगा:

1. **Sidebar Badge System Enhancement** - सभी badges में सिर्फ NEW/unread items show होंगे
2. **Enhanced Promotional Popup System** - State/Pincode filtering के साथ reseller dashboard popups

---

## Part 1: Sidebar Badge System Enhancement

### Current Problem
- Orders badge में सभी total orders count होता है (❌ wrong)
- Support में कोई badge नहीं है
- Notifications में कोई badge नहीं है

### Required Behavior
| Menu Item | Badge Shows | Condition |
|-----------|-------------|-----------|
| Orders | New unread orders | `admin_read_at IS NULL` (✅ Already correct in `useAdminBadges`) |
| Support | New unread tickets | `admin_read_at IS NULL` AND `status = 'open'` |
| Notifications | New templates/Active | Count of recently added templates (or active popups) |

### Solution Approach

**File: `src/hooks/useAdminBadges.ts`**

Add 2 new badge types:
```typescript
export interface AdminBadges {
  orders: number;
  resellers: number;
  kyc: number;
  payouts: number;
  support: number;       // NEW: Unread support tickets
  notifications: number; // NEW: New notification templates (last 7 days)
}
```

**Database Query for Support:**
```sql
SELECT COUNT(*) FROM support_tickets 
WHERE admin_read_at IS NULL 
AND status IN ('open', 'in_progress')
```

**Database Query for Notifications:**
```sql
SELECT COUNT(*) FROM notification_templates 
WHERE created_at > NOW() - INTERVAL '7 days'
AND is_active = true
```

**File: `src/components/layout/AppSidebar.tsx`**

Update `adminNav` to add badges:
```typescript
{ title: "Notifications", url: "/notifications", icon: Bell, badge: "notifications" },
{ title: "Support", url: "/support", icon: HelpCircle, badge: "support" },
```

Update `BadgeType`:
```typescript
type BadgeType = "orders" | "resellers" | "kyc" | "payouts" | "support" | "notifications";
```

---

## Part 2: Enhanced Promotional Popup System

### Current State Analysis
- Basic popup system exists with `notification_templates` table
- Fields present: `image_url`, `display_start`, `display_end`, `popup_duration`, `show_effects`
- Missing: State/Pincode targeting, multiple images support

### New Requirements

| Feature | Description |
|---------|-------------|
| Date Range | Start date से End date तक daily popup |
| Image Support | 1-2 images upload करने की capability |
| State Filter | Specific states को target करना |
| Pincode Filter | Specific pincodes को target करना |
| Default Selection | By default "All States, All Pincodes" selected |
| Daily Display | Daily जब panel खोले तब popup दिखे (until end date) |

### Database Changes Required

**Add new columns to `notification_templates`:**
```sql
ALTER TABLE notification_templates
ADD COLUMN target_states TEXT[] DEFAULT NULL,
ADD COLUMN target_pincodes TEXT[] DEFAULT NULL,
ADD COLUMN secondary_image_url TEXT DEFAULT NULL;
```

- `target_states`: Array of state names (NULL = All States)
- `target_pincodes`: Array of pincodes (NULL = All Pincodes)
- `secondary_image_url`: Optional second image for carousel

### Implementation Details

#### 2A. Update NotificationsPage.tsx

Add new form fields when `channel === "popup"`:

```typescript
// New form state
const [formData, setFormData] = useState({
  name: "",
  channel: "email",
  subject: "",
  body: "",
  // NEW popup-specific fields
  image_url: "",
  secondary_image_url: "",
  display_start: "",
  display_end: "",
  popup_duration: 5,
  notification_type: "standard",
  show_effects: false,
  target_states: [] as string[],    // Empty = All
  target_pincodes: "",              // Comma-separated
});
```

**UI for Popup Configuration:**
```
┌─────────────────────────────────────────────────┐
│ Create Popup Notification                       │
├─────────────────────────────────────────────────┤
│ Template Name: [________________]               │
│ Channel: [Popup ▼]                              │
│                                                 │
│ === Image Settings ===                          │
│ Primary Image URL: [________________]           │
│ Secondary Image (Optional): [________________]  │
│                                                 │
│ === Display Schedule ===                        │
│ Start Date: [__/__/____]  End Date: [__/__/____]│
│ Duration: [5] seconds                           │
│                                                 │
│ === Target Audience ===                         │
│ States: [✓ Select All] or [Select specific...] │
│        ┌─────────────────────┐                  │
│        │ □ Maharashtra        │                 │
│        │ □ Gujarat           │                 │
│        │ □ Karnataka         │                 │
│        │ ...                 │                  │
│        └─────────────────────┘                  │
│ Pincodes: [________________] (comma-separated)  │
│           Leave empty for all pincodes          │
│                                                 │
│ === Effects ===                                 │
│ Type: [○ Standard  ○ Celebration]               │
│ Show confetti & emojis: [✓]                    │
│                                                 │
│ Message Body:                                   │
│ ┌─────────────────────────────────────────────┐│
│ │                                             ││
│ └─────────────────────────────────────────────┘│
│                                                 │
│           [Cancel]  [Create Template]           │
└─────────────────────────────────────────────────┘
```

#### 2B. Update useActivePopups.ts

Add state/pincode filtering:

```typescript
export function useActivePopups() {
  const { user, isReseller } = useAuth();

  // Fetch user's state and pincode from reseller_details
  const { data: userLocation } = useQuery({
    queryKey: ["user-location", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("reseller_details")
        .select("state, pincode")
        .eq("user_id", user!.id)
        .single();
      return data;
    },
    enabled: !!user?.id && isReseller,
  });

  return useQuery({
    queryKey: ["active-popups", user?.id, userLocation],
    queryFn: async (): Promise<ActivePopup[]> => {
      // ... existing logic ...
      
      // Filter by location
      const locationFiltered = activeTemplates.filter((t) => {
        // If no target states specified, show to all
        const stateMatch = !t.target_states || 
          t.target_states.length === 0 || 
          t.target_states.includes(userLocation?.state);
        
        // If no target pincodes specified, show to all  
        const pincodeMatch = !t.target_pincodes || 
          t.target_pincodes.length === 0 || 
          t.target_pincodes.includes(userLocation?.pincode);
        
        return stateMatch && pincodeMatch;
      });
      
      // ... rest of logic ...
    },
  });
}
```

#### 2C. Update PromoPopup.tsx

Add support for multiple images (carousel):

```typescript
// If secondary_image_url exists, show carousel
{currentPopup.secondary_image_url ? (
  <Carousel>
    <CarouselContent>
      <CarouselItem>
        <img src={currentPopup.image_url} />
      </CarouselItem>
      <CarouselItem>
        <img src={currentPopup.secondary_image_url} />
      </CarouselItem>
    </CarouselContent>
    <CarouselPrevious />
    <CarouselNext />
  </Carousel>
) : (
  <img src={currentPopup.image_url} />
)}
```

---

## Files to Create/Modify

### Files to Modify

| File | Changes |
|------|---------|
| `src/hooks/useAdminBadges.ts` | Add support and notifications badge counts |
| `src/components/layout/AppSidebar.tsx` | Add badge type, add badges to Support & Notifications |
| `src/pages/notifications/NotificationsPage.tsx` | Add complete popup configuration UI |
| `src/hooks/useActivePopups.ts` | Add state/pincode filtering logic |
| `src/components/popups/PromoPopup.tsx` | Add carousel for multiple images |

### Database Migration Required

```sql
-- Add location targeting columns to notification_templates
ALTER TABLE notification_templates
ADD COLUMN IF NOT EXISTS target_states TEXT[] DEFAULT NULL,
ADD COLUMN IF NOT EXISTS target_pincodes TEXT[] DEFAULT NULL,
ADD COLUMN IF NOT EXISTS secondary_image_url TEXT DEFAULT NULL;
```

---

## Summary of Changes

### Badge System
1. **useAdminBadges.ts**: Add `support` (unread tickets) and `notifications` (new templates) counts
2. **AppSidebar.tsx**: Add badges to Support and Notifications menu items

### Popup System
1. **Database**: Add `target_states`, `target_pincodes`, `secondary_image_url` columns
2. **NotificationsPage.tsx**: Full popup configuration UI with:
   - Date range picker (start/end)
   - Image URL inputs (primary + secondary)
   - State multi-select with "Select All" option
   - Pincode input (comma-separated)
   - Celebration effects toggle
3. **useActivePopups.ts**: Filter popups by reseller's state and pincode
4. **PromoPopup.tsx**: Show image carousel if 2 images provided

### Expected Result
- Admin sidebar shows accurate unread counts for all sections
- Admin can create targeted popup campaigns for specific states/pincodes
- Resellers only see popups meant for their location
- Popups show daily until end date (dismissals reset each day)

