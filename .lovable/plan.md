

# Comprehensive Landing Page Website + Enhanced KYC Plan

## Overview

यह plan दो major components को cover करता है:
1. **Public Landing Page Website** - Earnify business को promote करने के लिए
2. **Enhanced KYC System** - Aadhaar Front/Back + PAN + Photo upload

---

## Part 1: Public Landing Page Website

### Concept
एक professional, conversion-focused landing page जो digital earning opportunity को showcase करे और visitors को reseller बनने के लिए encourage करे।

### Page Structure

```
┌─────────────────────────────────────────────────────────────┐
│                      LANDING PAGE                           │
├─────────────────────────────────────────────────────────────┤
│  1. HERO SECTION                                            │
│     - Business Name & Tagline (from branding settings)      │
│     - Compelling headline about earning money               │
│     - CTA Button: "Start Earning Today" → /auth             │
│     - Trust badges / Stats                                  │
├─────────────────────────────────────────────────────────────┤
│  2. ABOUT SECTION                                           │
│     - What is Earnify / Business Description                │
│     - How it works (3-step process)                         │
│     - Benefits of joining                                   │
├─────────────────────────────────────────────────────────────┤
│  3. SUCCESS STORIES SECTION                                 │
│     - 20-30 Partner Photos with Earnings                    │
│     - "₹50,000/month", "₹1.5 Lakh/month", etc.              │
│     - Grid layout with carousel on mobile                   │
│     - Editable from Admin Settings                          │
├─────────────────────────────────────────────────────────────┤
│  4. VIDEO TESTIMONIALS SECTION                              │
│     - YouTube Shorts/Reels embedded                         │
│     - Carousel of 4-5 videos per view                       │
│     - Auto-scroll with pause on hover                       │
├─────────────────────────────────────────────────────────────┤
│  5. FEATURES / BENEFITS SECTION                             │
│     - High Profit Margins                                   │
│     - Work from Home                                        │
│     - No Investment Required                                │
│     - Quick Payouts                                         │
├─────────────────────────────────────────────────────────────┤
│  6. HOW TO EARN SECTION                                     │
│     - Step-by-step earning guide                            │
│     - Commission structure overview                         │
├─────────────────────────────────────────────────────────────┤
│  7. PRODUCTS/COURSES PREVIEW                                │
│     - Showcase top digital products                         │
│     - Pricing tiers                                         │
├─────────────────────────────────────────────────────────────┤
│  8. FAQ SECTION                                             │
│     - Common questions answered                             │
│     - Accordion style                                       │
├─────────────────────────────────────────────────────────────┤
│  9. CONTACT SECTION                                         │
│     - Business Email, Phone (from settings)                 │
│     - WhatsApp link                                         │
│     - Address                                               │
│     - Contact form                                          │
├─────────────────────────────────────────────────────────────┤
│  10. FOOTER                                                 │
│     - Quick links                                           │
│     - Social media                                          │
│     - Copyright with Business Name                          │
│     - Login/Signup button                                   │
└─────────────────────────────────────────────────────────────┘
```

### Admin Settings for Website Content

**New Tab in Settings: "Website Content"**

| Section | Editable Fields |
|---------|-----------------|
| Hero | Headline, Subheadline, CTA Text, Background Image |
| About | Description, 3-step process text |
| Success Stories | Array of {photo_url, name, earnings, testimonial} |
| Video Testimonials | Array of {youtube_url, title} |
| Features | Array of {icon, title, description} |
| How to Earn | Steps content |
| FAQ | Array of {question, answer} |
| Contact | WhatsApp number, Social links |

### Database Changes Required

**New table: `website_content`**
```sql
CREATE TABLE website_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT UNIQUE NOT NULL,
  content JSONB NOT NULL,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Pre-populate sections
INSERT INTO website_content (section_key, content) VALUES
('hero', '{"headline": "घर बैठे लाखों कमाएं", "subheadline": "Digital Products बेचकर अपना Business शुरू करें"}'),
('about', '{"description": "...", "steps": [...]}'),
('success_stories', '[]'),
('video_testimonials', '[]'),
('features', '[]'),
('faq', '[]'),
('contact', '{"whatsapp": "", "social": {}}');

-- RLS Policy (public read, admin write)
ALTER TABLE website_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read website content"
ON website_content FOR SELECT TO anon, authenticated
USING (is_active = true);

CREATE POLICY "Admins can manage website content"
ON website_content FOR ALL
USING (public.has_role(auth.uid(), 'super_admin'))
WITH CHECK (public.has_role(auth.uid(), 'super_admin'));
```

### File Structure for Website

| File | Purpose |
|------|---------|
| `src/pages/website/LandingPage.tsx` | Main public landing page |
| `src/components/website/HeroSection.tsx` | Hero with CTA |
| `src/components/website/AboutSection.tsx` | About business |
| `src/components/website/SuccessStoriesSection.tsx` | Partner earnings grid |
| `src/components/website/VideoTestimonialsSection.tsx` | YouTube carousel |
| `src/components/website/FeaturesSection.tsx` | Benefits cards |
| `src/components/website/HowToEarnSection.tsx` | Earning guide |
| `src/components/website/FAQSection.tsx` | Accordion FAQ |
| `src/components/website/ContactSection.tsx` | Contact form |
| `src/components/website/WebsiteFooter.tsx` | Footer |
| `src/components/website/WebsiteNavbar.tsx` | Top navbar |
| `src/components/settings/WebsiteContentTab.tsx` | Admin editor |
| `src/hooks/useWebsiteContent.ts` | Fetch website content |

### Routing Changes

```typescript
// In App.tsx
<Route path="/website" element={<LandingPage />} />  // Public route
<Route path="/join" element={<Navigate to="/auth" />} />  // Alias
```

### Key UI Components

**Hero Section Design:**
```
┌─────────────────────────────────────────────────┐
│  [Logo]          Login  |  Join Now             │
├─────────────────────────────────────────────────┤
│                                                 │
│     घर बैठे कमाएं                               │
│     ₹50,000 - ₹2,00,000 हर महीने                │
│                                                 │
│     Digital products बेचकर अपना                 │
│     earning potential unlock करें               │
│                                                 │
│     [🚀 अभी Join करें - FREE]                   │
│                                                 │
│     ✓ 500+ Active Partners                      │
│     ✓ ₹10 Crore+ Paid Out                       │
│     ✓ 24/7 Support                              │
│                                                 │
└─────────────────────────────────────────────────┘
```

**Success Stories Grid:**
```
┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐
│  Photo  │ │  Photo  │ │  Photo  │ │  Photo  │
│ ₹1.5L/m │ │ ₹80K/m  │ │ ₹2L/m   │ │ ₹50K/m  │
│  Name   │ │  Name   │ │  Name   │ │  Name   │
└─────────┘ └─────────┘ └─────────┘ └─────────┘
     (Grid continues for 20-30 people)
```

**Video Testimonials Carousel:**
```
┌───────────────────────────────────────────────────┐
│  ←  [Reel 1] [Reel 2] [Reel 3] [Reel 4] [Reel 5] →│
│      (Auto-scroll, YouTube Shorts embedded)       │
└───────────────────────────────────────────────────┘
```

---

## Part 2: Enhanced KYC System

### Current KYC Fields
- Aadhaar Number + Single Document
- PAN Number + Single Document

### New KYC Requirements

| Document | Required Fields |
|----------|-----------------|
| Aadhaar Front | Image upload (front side) |
| Aadhaar Back | Image upload (back side) |
| PAN Card | Image upload |
| Profile Photo | User's photo (passport size) |

### Database Changes

**Alter `reseller_details` table:**
```sql
ALTER TABLE reseller_details
ADD COLUMN aadhaar_front_url TEXT,
ADD COLUMN aadhaar_back_url TEXT,
ADD COLUMN profile_photo_url TEXT;

-- Rename existing column for clarity
-- aadhaar_document_url → keep as legacy/single upload
```

### Updated KYC Upload UI

```
┌─────────────────────────────────────────────────────────┐
│  KYC Documents                              [Pending]   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  📷 Profile Photo *                                     │
│  ┌─────────────┐                                        │
│  │   [Upload]  │  Passport size photo required          │
│  └─────────────┘                                        │
│                                                         │
│  🪪 Aadhaar Card *                                      │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Aadhaar Number: [____ ____ ____]                │  │
│  │                                                   │  │
│  │  Front Side        Back Side                      │  │
│  │  ┌──────────┐     ┌──────────┐                   │  │
│  │  │ [Upload] │     │ [Upload] │                   │  │
│  │  └──────────┘     └──────────┘                   │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
│  🆔 PAN Card *                                          │
│  ┌──────────────────────────────────────────────────┐  │
│  │  PAN Number: [__________]                        │  │
│  │                                                   │  │
│  │  ┌──────────────┐                                │  │
│  │  │   [Upload]   │                                │  │
│  │  └──────────────┘                                │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
│  ℹ️ All documents must be clear and readable            │
└─────────────────────────────────────────────────────────┘
```

### KYC Completion Logic

```typescript
const isKYCComplete = (resellerDetails) => {
  return (
    resellerDetails.aadhaar_number &&
    resellerDetails.aadhaar_front_url &&
    resellerDetails.aadhaar_back_url &&
    resellerDetails.pan_number &&
    resellerDetails.pan_document_url &&
    resellerDetails.profile_photo_url
  );
};
```

### Files to Modify for KYC

| File | Changes |
|------|---------|
| `src/components/profile/KYCDocumentUpload.tsx` | Add Aadhaar front/back + Profile photo |
| `src/components/onboarding/OnboardingWizard.tsx` | Update KYC step validation |
| `src/components/resellers/ResellerDetailDialog.tsx` | Show all 4 documents in admin view |
| `src/pages/kyc/KYCVerificationPage.tsx` | Display all documents for verification |

---

## Part 3: Admin Sidebar Navigation Update

**Add "Website" menu item:**
```typescript
// In AppSidebar.tsx
{ 
  title: "Website", 
  icon: Globe,
  items: [
    { title: "Landing Page", url: "/website", icon: ExternalLink, external: true },
    { title: "Content Editor", url: "/settings?tab=website", icon: Edit },
  ]
}
```

---

## Summary of All Changes

### New Files to Create

| File | Description |
|------|-------------|
| `src/pages/website/LandingPage.tsx` | Public landing page |
| `src/components/website/HeroSection.tsx` | Hero with animated stats |
| `src/components/website/AboutSection.tsx` | Business description |
| `src/components/website/SuccessStoriesSection.tsx` | Partner earnings showcase |
| `src/components/website/VideoTestimonialsSection.tsx` | YouTube Shorts carousel |
| `src/components/website/FeaturesSection.tsx` | Benefits grid |
| `src/components/website/HowToEarnSection.tsx` | Step-by-step guide |
| `src/components/website/FAQSection.tsx` | Accordion Q&A |
| `src/components/website/ContactSection.tsx` | Contact form + info |
| `src/components/website/WebsiteFooter.tsx` | Footer with links |
| `src/components/website/WebsiteNavbar.tsx` | Sticky top navbar |
| `src/components/settings/WebsiteContentTab.tsx` | Admin content editor |
| `src/hooks/useWebsiteContent.ts` | Fetch website content hook |

### Files to Modify

| File | Changes |
|------|---------|
| `src/App.tsx` | Add `/website` public route |
| `src/components/layout/AppSidebar.tsx` | Add Website menu |
| `src/pages/settings/SettingsPage.tsx` | Add Website Content tab |
| `src/components/profile/KYCDocumentUpload.tsx` | Add Aadhaar front/back + Photo |
| `src/components/resellers/ResellerDetailDialog.tsx` | Show all KYC docs |

### Database Migrations

1. **Create `website_content` table** with RLS
2. **Alter `reseller_details`** - Add `aadhaar_front_url`, `aadhaar_back_url`, `profile_photo_url`

---

## Additional Suggestions for Enhancement

### 1. SEO Optimization
- Add meta tags dynamically from branding settings
- Open Graph tags for social sharing
- Structured data (JSON-LD) for search engines

### 2. Analytics Integration
- Track page views and button clicks
- Conversion tracking for signups

### 3. Multi-language Support
- Hindi/English toggle for landing page
- Store content in both languages

### 4. Live Chat Widget
- WhatsApp floating button
- Quick inquiry form

### 5. Referral Link Support
- Landing page with referral code: `/website?ref=ABC123`
- Auto-assign referrer on signup

### 6. Mobile App Banner
- "Download our app" banner (future feature)

### 7. Social Proof Widgets
- Real-time notification: "राहुल ने अभी ₹5,000 कमाए!"
- Live counter of total earnings paid

### 8. Video Background in Hero
- Engaging video loop in hero section
- Auto-play muted with sound on click

### 9. Testimonial Rating System
- Star ratings from partners
- Average rating display

### 10. Partner Level Badges
- Bronze, Silver, Gold, Platinum tiers
- Display on success stories

---

## Implementation Priority

| Phase | Features |
|-------|----------|
| Phase 1 | Landing page with Hero, About, Features, Contact |
| Phase 2 | Success Stories section with admin editor |
| Phase 3 | Video testimonials carousel |
| Phase 4 | Enhanced KYC with Aadhaar front/back + Photo |
| Phase 5 | FAQ, How to Earn sections |
| Phase 6 | Analytics, SEO, Multi-language |

