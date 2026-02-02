
# Implementation Plan: Product Enhancement and Commission Flow System

## Overview

This plan covers five major feature implementations:
1. **Commission Flow**: How resellers receive their commission when they sell a product
2. **Rename "Courses" to "Products"**: Update all terminology throughout the application
3. **Product Image Upload**: Add product image upload functionality
4. **Product Tags System**: Create a tagging system with promotional badges (Sale, Hot, Discount)
5. **New Order Popup Notifications**: Real-time popup and sidebar badge for new orders

---

## Feature 1: Commission Flow - How Resellers Receive Commission

### Current System Analysis

The system already has a commission flow implemented:
- When an order is confirmed, a trigger `calculate_order_commission()` creates a commission record with `status: pending`
- When the admin approves the commission (changes status to `approved`), the trigger `credit_wallet_on_commission_approved()` automatically:
  - Credits the `wallet_balance` in `reseller_details`
  - Updates `total_earnings`
  - Creates a `wallet_transactions` record

### Recommended Commission Flow

```text
+------------------+     +------------------+     +------------------+
|  Reseller Sells  | --> | Order Created    | --> | Order Confirmed  |
|  a Product       |     | (status: pending)|     | by Admin         |
+------------------+     +------------------+     +------------------+
                                                          |
                                                          v
+------------------+     +------------------+     +------------------+
|  Commission      | <-- | Commission       | <-- | Commission       |
|  Credited to     |     | Auto-Approved    |     | Record Created   |
|  Wallet          |     | (on order confirm)|    | (status: pending)|
+------------------+     +------------------+     +------------------+
                                |
                                v
+------------------+     +------------------+
|  Reseller        | --> | Payout Processed |
|  Requests Payout |     | by Finance Team  |
+------------------+     +------------------+
```

### Implementation Changes Required

**Option A (Recommended): Auto-Approve Commission When Order is Confirmed**
- Modify the commission creation logic so that when `order_status = 'confirmed'`, the commission is automatically set to `status: 'approved'`
- This triggers the wallet credit immediately
- No manual commission approval needed

**Option B: Separate Commission Approval Step**
- Keep commission as `pending` after order confirmation
- Admin/Finance manually approves each commission
- More control but adds extra workflow step

### UI Enhancements for Commission Visibility

**Reseller Dashboard:**
- "Pending Earnings" card: Shows commissions awaiting approval
- "Approved Earnings" card: Shows approved/available balance
- "Total Earnings" card: Lifetime earnings

**Reseller Wallet Page:**
- Transaction history with clear status indicators
- "Request Payout" button (only when wallet_balance > 0)
- Payout request history with status tracking

---

## Feature 2: Rename "Courses" to "Products"

### Files to Modify

| Location | Change |
|----------|--------|
| `src/pages/courses/CoursesList.tsx` | Rename to `ProductsList.tsx`, update all labels |
| `src/pages/products/ProductsPage.tsx` | Already named Products, update internal references |
| `src/components/layout/AppSidebar.tsx` | Update menu labels from "Courses" to "Products" |
| `src/App.tsx` | Update route paths if needed |
| All dialogs and forms | Update button/title text |
| Database tables | Keep as `courses` (internal), only update display text |

### No Database Changes Required
- The table will remain `courses` internally
- Only UI labels change to "Products"

---

## Feature 3: Product Image Upload

### Database Changes

Add new column to `courses` table:
```sql
ALTER TABLE courses ADD COLUMN IF NOT EXISTS image_url TEXT;
```

### Storage Bucket

Create new storage bucket:
- Name: `product-images`
- Public access: Yes (for displaying images)

### UI Changes

**Add Product Form:**
1. Add image upload field with preview
2. Support drag-and-drop or click to upload
3. Show thumbnail preview after upload
4. Store URL in `image_url` column

**Product Cards (Reseller View):**
- Replace the icon placeholder with actual product image
- Fallback to icon if no image

### Implementation Approach

```text
+----------------+     +----------------+     +----------------+
| User selects   | --> | Upload to      | --> | Store URL in   |
| image file     |     | product-images |     | courses.image  |
+----------------+     | bucket         |     | _url column    |
                       +----------------+     +----------------+
```

---

## Feature 4: Product Tags System

### Database Changes

**Create new table: `product_tags`**
```sql
CREATE TABLE product_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,                    -- e.g., "Sale", "Hot", "New"
  badge_color TEXT NOT NULL,             -- e.g., "#FF0000", "#FFA500"
  badge_text_color TEXT DEFAULT '#FFFFFF',
  discount_percentage NUMERIC,           -- Optional: e.g., 50 for 50% off
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Create junction table: `course_tags`**
```sql
CREATE TABLE course_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES product_tags(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(course_id, tag_id)
);
```

### UI Components

**Tag Management Page (Admin):**
- List all tags with color preview
- Create new tag: Name, Color, Optional Discount %
- Edit/Delete existing tags
- Pre-defined tags: "Sale", "Hot", "Best Seller", "New", "Limited Time"

**Product Form:**
- Multi-select dropdown to assign tags to product
- Tag badges preview

**Product Display (Reseller Products Page):**
- Show tag badges on product cards
- Corner ribbon style for promotional tags

### Visual Design

```text
+----------------------------------+
|  [HOT]  [50% OFF]               |
|  +-----------------------------+ |
|  |                             | |
|  |      Product Image          | |
|  |                             | |
|  +-----------------------------+ |
|  Product Name                    |
|  ₹1,999  ₹3,999 (strikethrough)  |
|  [Sell This Product]            |
+----------------------------------+
```

---

## Feature 5: New Order Popup Notifications

### Implementation Approach

**1. Real-time Subscription (Supabase Realtime)**
```typescript
// Subscribe to new orders
supabase
  .channel('new-orders')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'orders'
  }, handleNewOrder)
  .subscribe()
```

**2. Popup Toast Notification**
- Use Sonner toast with custom styling
- Auto-dismiss after 5-7 seconds
- Click to navigate to Orders page
- Sound notification (optional)

**3. Sidebar Badge Counter**
- Show unread order count on Orders menu item
- Red badge with count (similar to notification bell)
- Clear count when admin views the order

### Database Changes

Already have `admin_read_at` column in orders table. Use this to track:
- `NULL` = unread/new order
- `TIMESTAMP` = admin has viewed

### UI Components

**New Order Popup:**
```text
+----------------------------------------+
|  🛒 New Order Received!                |
|  Order #TN20260202-12345               |
|  Customer: John Doe                    |
|  Amount: ₹9,999                        |
|  [View Order]                          |
+----------------------------------------+
```

**Sidebar Badge:**
```text
Orders [3] <-- Red badge showing 3 unread orders
```

### Realtime Configuration

Enable realtime on orders table:
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
```

---

## Technical Implementation Details

### Files to Create

| File | Purpose |
|------|---------|
| `src/components/products/ProductImageUpload.tsx` | Image upload component |
| `src/components/products/ProductTagBadge.tsx` | Tag badge display component |
| `src/pages/settings/TagsManagementPage.tsx` | Admin tag management |
| `src/hooks/useRealtimeOrders.ts` | Real-time order subscription |
| `src/components/notifications/NewOrderToast.tsx` | Custom order popup |

### Files to Modify

| File | Changes |
|------|---------|
| `src/pages/courses/CoursesList.tsx` | Rename labels, add image upload, add tag selection |
| `src/pages/products/ProductsPage.tsx` | Show product images and tags |
| `src/components/layout/AppSidebar.tsx` | Add unread order badge, rename labels |
| `src/App.tsx` | Add routes for tag management |

### Database Migrations Required

1. Add `image_url` column to `courses`
2. Create `product_tags` table
3. Create `course_tags` junction table
4. Create `product-images` storage bucket
5. Enable realtime on `orders` table

---

## Summary of Changes

| Feature | Database | Frontend | Priority |
|---------|----------|----------|----------|
| Commission Flow | Modify trigger for auto-approve | Dashboard enhancements | High |
| Rename to Products | None | Label changes across app | Medium |
| Product Images | Add column + bucket | Upload component + display | High |
| Product Tags | 2 new tables | Tag management + badges | Medium |
| Order Popups | Enable realtime | Toast + sidebar badge | High |

---

## Estimated Implementation Steps

1. **Database Migration** - Create tables, columns, storage bucket
2. **Rename Courses to Products** - UI label updates
3. **Product Image Upload** - Storage integration + UI component
4. **Product Tags System** - Tag CRUD + product assignment
5. **Real-time Order Notifications** - Supabase realtime + popup UI
6. **Commission Flow Enhancement** - Auto-approve trigger modification

