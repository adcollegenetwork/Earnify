

# Comprehensive Enhancement Plan

## Overview

यह plan 4 major features को cover करता है जो आपने request किया है। प्रत्येक feature को detail में explain किया गया है।

---

## Feature 1: Leaderboard Profile Pictures

### Current State
- Leaderboard में currently `AvatarFallback` (initials) show होता है
- Profile query में `avatar_url` fetch नहीं हो रहा

### Required Changes

| File | Change |
|------|--------|
| `src/components/dashboard/ResellerLeaderboard.tsx` | Add `avatar_url` to profile query and display `AvatarImage` |

**Implementation:**
```typescript
// Line 33-36: Update profile query
const { data: profiles } = await supabase
  .from("profiles")
  .select("user_id, full_name, avatar_url")  // Add avatar_url
  .in("user_id", userIds);

// Line 191-200: Update Avatar component
<Avatar className={`h-10 w-10 ${getAvatarGradient(entry.rank)}`}>
  <AvatarImage src={entry.avatarUrl} alt={entry.name} />
  <AvatarFallback className={getAvatarGradient(entry.rank)}>
    {initials}
  </AvatarFallback>
</Avatar>
```

---

## Feature 2: Branding Settings Reflection Across App

### Current State
- Branding settings save होता है database में
- Colors apply होता है CSS variables में
- But Business Name और Tagline application में reflect नहीं होता

### Required Changes

| File | Change |
|------|--------|
| `src/components/layout/AppSidebar.tsx` | Fetch branding settings and show dynamic business name/tagline |
| `src/lib/BrandingProvider.tsx` | **NEW** - Create context to provide branding data app-wide |
| `src/App.tsx` | Wrap app with BrandingProvider |
| `index.html` | Update favicon dynamically |

**New BrandingProvider Hook:**
```typescript
// New file: src/hooks/useBranding.ts
export function useBranding() {
  return useQuery({
    queryKey: ["branding-settings"],
    queryFn: async () => {
      const { data } = await supabase
        .from("branding_settings")
        .select("*");
      return {
        businessName: data.find(s => s.setting_key === "business_info")?.setting_value?.name || "Technosters",
        tagline: data.find(s => s.setting_key === "business_info")?.setting_value?.tagline || "Partner Portal",
        logo: data.find(s => s.setting_key === "logo")?.setting_value?.url,
        // ... other settings
      };
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 mins
  });
}
```

**Sidebar Update:**
- Replace hardcoded "Technosters" with `branding.businessName`
- Replace "Partner Portal" with `branding.tagline`
- Show dynamic logo if available

---

## Feature 3: Integrated KYC + Address Fields + Sales Analytics

### 3A: Merge KYC into Reseller View Details

**Current Flow:**
```
Resellers List → Click View → Limited details
KYC Verification → Separate page → Review documents
```

**New Flow:**
```
Resellers List → Click View Details → 
├── Profile Information
├── Sales & Wallet Stats
├── Bank Accounts
├── KYC Documents (View + Approve/Reject)
├── Address Information
└── Validity Management
```

### Required Changes

| File | Change |
|------|--------|
| `src/pages/users/ResellersList.tsx` | Add "View Details" dialog with KYC section and address |
| `src/components/resellers/ResellerDetailDialog.tsx` | **NEW** - Complete reseller detail view with KYC |

**New Dialog Component:**
```typescript
// New file: src/components/resellers/ResellerDetailDialog.tsx
export function ResellerDetailDialog({ reseller, open, onOpenChange }) {
  return (
    <Dialog>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <Tabs defaultValue="profile">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="kyc">KYC Documents</TabsTrigger>
            <TabsTrigger value="bank">Bank Accounts</TabsTrigger>
            <TabsTrigger value="sales">Sales</TabsTrigger>
          </TabsList>
          
          <TabsContent value="profile">
            {/* Name, Email, Phone, Address (State, Pincode) */}
          </TabsContent>
          
          <TabsContent value="kyc">
            {/* Aadhaar, PAN documents with Approve/Reject buttons */}
          </TabsContent>
          
          <TabsContent value="bank">
            {/* Bank accounts list */}
          </TabsContent>
          
          <TabsContent value="sales">
            {/* Sales history for this reseller */}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
```

### 3B: Add Address Fields (State, Pincode)

**Database Migration Required:**
```sql
ALTER TABLE reseller_details
ADD COLUMN state TEXT,
ADD COLUMN pincode TEXT;
```

| File | Change |
|------|--------|
| `src/pages/profile/ProfilePage.tsx` | Add State and Pincode fields for reseller to fill |
| `src/components/resellers/ResellerDetailDialog.tsx` | Display address in admin view |

### 3C: New Sales Analytics Tab (Super Admin Only)

**New Page:** `/analytics/sales-geography`

| Feature | Description |
|---------|-------------|
| State-wise Sales | Bar chart showing sales by state |
| Pincode-wise Sales | Drill-down into specific pincodes |
| Top 10/100 Resellers | Filter to show top performers |
| Reseller Table | Sortable by sales, filterable by state/pincode |

**Database Query:**
```sql
SELECT 
  rd.state,
  rd.pincode,
  rd.user_id,
  p.full_name,
  rd.total_sales,
  rd.sales_count
FROM reseller_details rd
JOIN profiles p ON p.user_id = rd.user_id
ORDER BY rd.total_sales DESC
LIMIT 100;
```

**Required Files:**

| File | Description |
|------|-------------|
| `src/pages/analytics/SalesGeographyPage.tsx` | **NEW** - Main analytics page |
| `src/components/layout/AppSidebar.tsx` | Add "Analytics" section for super admin |

**UI Components:**
- State dropdown filter
- Pincode search input
- Toggle for Top 10 / Top 100 / All
- Bar chart for state-wise sales
- Table with reseller data

---

## Feature 4: Enhanced Notification System with Popup

### Current State
- Email and WhatsApp templates exist
- No in-app popup notifications

### New Features Required

| Feature | Description |
|---------|-------------|
| Popup Channel | New notification type: "popup" |
| Image Upload | Admin can upload/set image URL for popup |
| Duration Settings | How long popup shows (in seconds) |
| Active Period | Start/End date for notification display |
| Effects | Confetti/emoji effects for celebration-style popups |
| Dismissible | User can close popup, but it shows again next day |

### Database Migration:

```sql
-- Add new columns to notification_templates
ALTER TABLE notification_templates
ADD COLUMN type TEXT DEFAULT 'standard', -- 'standard', 'celebration'
ADD COLUMN image_url TEXT,
ADD COLUMN popup_duration INTEGER DEFAULT 5, -- seconds
ADD COLUMN display_start DATE,
ADD COLUMN display_end DATE,
ADD COLUMN show_effects BOOLEAN DEFAULT false;

-- Track which users have dismissed which popups on which day
CREATE TABLE popup_dismissals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  template_id UUID REFERENCES notification_templates(id) ON DELETE CASCADE,
  dismissed_on DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, template_id, dismissed_on)
);

-- RLS for popup_dismissals
ALTER TABLE popup_dismissals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own dismissals"
ON popup_dismissals FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());
```

### Required Files:

| File | Change |
|------|--------|
| `src/pages/notifications/NotificationsPage.tsx` | Add popup template creation with image, duration, effects |
| `src/components/popups/PromoPopup.tsx` | **NEW** - Display popup on reseller dashboard |
| `src/pages/Dashboard.tsx` | Include `PromoPopup` component |
| `src/hooks/useActivePopups.ts` | **NEW** - Fetch active popups for current user |

**Template Creation UI Additions:**
```typescript
// In NotificationsPage.tsx dialog
<Select value={formData.channel}>
  <SelectItem value="email">Email</SelectItem>
  <SelectItem value="whatsapp">WhatsApp</SelectItem>
  <SelectItem value="popup">Dashboard Popup</SelectItem>  // NEW
</Select>

{formData.channel === "popup" && (
  <>
    <Input label="Image URL" value={formData.image_url} />
    <Input type="number" label="Duration (seconds)" value={formData.popup_duration} />
    <Input type="date" label="Show From" value={formData.display_start} />
    <Input type="date" label="Show Until" value={formData.display_end} />
    <Select value={formData.type}>
      <SelectItem value="standard">Standard Popup</SelectItem>
      <SelectItem value="celebration">Celebration (with effects)</SelectItem>
    </Select>
    <Checkbox label="Show confetti & emojis" checked={formData.show_effects} />
  </>
)}
```

**Popup Component:**
```typescript
// New file: src/components/popups/PromoPopup.tsx
export function PromoPopup() {
  const { user, role } = useAuth();
  const { data: popups } = useActivePopups();
  const [currentPopup, setCurrentPopup] = useState(null);
  
  useEffect(() => {
    // Show first active popup that hasn't been dismissed today
    if (role === "reseller" && popups?.length > 0) {
      setCurrentPopup(popups[0]);
      
      // Auto-close after duration
      setTimeout(() => {
        dismissPopup(currentPopup.id);
      }, currentPopup.popup_duration * 1000);
      
      // Show effects if celebration type
      if (currentPopup.show_effects) {
        triggerConfetti();
      }
    }
  }, [popups, role]);
  
  return (
    <Dialog open={!!currentPopup}>
      <DialogContent>
        {currentPopup?.show_effects && (
          <div className="absolute inset-0 pointer-events-none">
            {/* Floating emojis animation */}
          </div>
        )}
        <img src={currentPopup?.image_url} />
        <h2>{currentPopup?.name}</h2>
        <p>{currentPopup?.body}</p>
        <Button onClick={() => dismissPopup(currentPopup.id)}>
          Close
        </Button>
      </DialogContent>
    </Dialog>
  );
}
```

---

## Complete File List

### New Files to Create

| File | Purpose |
|------|---------|
| `src/hooks/useBranding.ts` | Branding settings hook |
| `src/components/resellers/ResellerDetailDialog.tsx` | Complete reseller view with KYC |
| `src/pages/analytics/SalesGeographyPage.tsx` | Sales by location analytics |
| `src/components/popups/PromoPopup.tsx` | Promotional popup display |
| `src/hooks/useActivePopups.ts` | Fetch active popup notifications |

### Files to Modify

| File | Changes |
|------|---------|
| `src/components/dashboard/ResellerLeaderboard.tsx` | Add avatar_url to display profile pics |
| `src/components/layout/AppSidebar.tsx` | Use dynamic branding, add Analytics nav |
| `src/pages/users/ResellersList.tsx` | Add View Details dialog |
| `src/pages/profile/ProfilePage.tsx` | Add State/Pincode fields for resellers |
| `src/pages/notifications/NotificationsPage.tsx` | Add popup template options |
| `src/pages/Dashboard.tsx` | Include PromoPopup component |
| `src/App.tsx` | Add route for analytics page |

### Database Migrations

1. **Add address columns to reseller_details:**
   - `state` TEXT
   - `pincode` TEXT

2. **Enhance notification_templates:**
   - `type` TEXT (standard/celebration)
   - `image_url` TEXT
   - `popup_duration` INTEGER
   - `display_start` DATE
   - `display_end` DATE
   - `show_effects` BOOLEAN

3. **New table popup_dismissals:**
   - Track user dismissals per day

---

## Summary

| Feature | Complexity | Priority |
|---------|------------|----------|
| Leaderboard Profile Pics | Low | High |
| Branding Reflection | Medium | High |
| KYC Integration + Address | High | High |
| Sales Analytics Page | High | Medium |
| Popup Notification System | High | Medium |

**Estimated Implementation:** 4-5 development phases

