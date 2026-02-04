
## Plan: User Role Selection + Password Reset for Super Admin

---

### Overview

इस plan में दो features implement होंगे:

1. **Role Selection** - जब super admin नया user add करे या existing reseller को edit करे, तो role select करने का option मिले (reseller, super_admin, finance, support)

2. **Password Reset** - Super admin किसी भी user का password reset/update कर सके

---

### Feature 1: Role Selection in Add/Edit User

#### Current System Analysis

- **Available Roles** (from `app_role` enum): `super_admin`, `manager`, `reseller`, `finance`, `support`
- **Note**: Memory says "Manager" role is removed, but it still exists in enum. We'll exclude it from UI.
- Current "Add Reseller" dialog only creates resellers, no role selection option

#### Changes Required

**File: `src/pages/users/ResellersList.tsx`**

1. **Update Form State** (around line 103-109):
   - Add `role` field to `resellerForm` state
   - Default value: `"reseller"`

2. **Add Role Dropdown in Dialog** (around lines 526-572):
   - Add a Select component for role selection
   - Options: Reseller, Super Admin, Finance, Support
   - Show warning when selecting admin roles

3. **Update Create Mutation** (around lines 192-233):
   - After creating user, update the `user_roles` table with selected role
   - Currently it just creates via signUp which auto-assigns "reseller"
   - Need to update the role if different from "reseller"

4. **Rename Button and Dialog**:
   - Change "Add Reseller" to "Add User" (since we can now add any role)
   - Update dialog title accordingly

**File: `src/components/resellers/ResellerDetailDialog.tsx`**

1. **Add Role Tab or Section**:
   - Show current role of the user
   - Allow super admin to change role via dropdown
   - Implement role update mutation

---

### Feature 2: Password Reset by Super Admin

#### Approach

We need a new Edge Function because password updates require `SUPABASE_SERVICE_ROLE_KEY` which is only available server-side.

**New File: `supabase/functions/admin-update-user/index.ts`**

This edge function will handle admin operations:
- Verify requesting user is super_admin
- Update target user's password using `auth.admin.updateUserById()`

#### Frontend Changes

**File: `src/pages/users/ResellersList.tsx`**

1. **Add "Reset Password" option** in the dropdown menu for each user
2. **Add Dialog** for password reset with:
   - New password input field
   - Confirm password field
   - Submit button

**File: `src/components/resellers/ResellerDetailDialog.tsx`**

1. **Add Password Reset Section** in the Security tab or new tab
2. Allow super admin to set new password for the user

---

### Technical Implementation Details

#### Part A: Role Selection

```text
Form Changes:
┌──────────────────────────────────────┐
│       Add New User Dialog            │
├──────────────────────────────────────┤
│ Full Name: [________________]        │
│ Email:     [________________]        │
│ Password:  [________________]        │
│ Phone:     [________________]        │
│ Region:    [________________]        │
│                                      │
│ User Role: [ Reseller      ▼]        │
│            ├─ Reseller               │
│            ├─ Super Admin            │
│            ├─ Finance                │
│            └─ Support                │
│                                      │
│        [Cancel]  [Create User]       │
└──────────────────────────────────────┘
```

**Role Update Logic:**
1. User creates via `supabase.auth.signUp()` - this creates default "reseller" role via database trigger
2. If selected role is different, update `user_roles` table:
   ```sql
   UPDATE user_roles SET role = 'super_admin' WHERE user_id = 'xxx'
   ```

#### Part B: Password Reset Edge Function

```text
Edge Function: admin-update-user

Request:
{
  "action": "update_password",
  "targetUserId": "uuid",
  "newPassword": "string"
}

Flow:
1. Verify Authorization header has valid token
2. Check if user is super_admin via user_roles table
3. Call supabase.auth.admin.updateUserById() with new password
4. Return success/error
```

**Security Checks:**
- Only super_admin can call this function
- Validate password strength (min 8 chars)
- Log action to audit_logs

---

### Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| `supabase/functions/admin-update-user/index.ts` | **CREATE** | Edge function for password reset and other admin operations |
| `src/pages/users/ResellersList.tsx` | MODIFY | Add role selection in Add dialog, add password reset option |
| `src/components/resellers/ResellerDetailDialog.tsx` | MODIFY | Add role change section, add password reset section |

---

### UI Changes Summary

1. **Add User Dialog** (ResellersList.tsx):
   - Add "User Role" dropdown with options: Reseller, Super Admin, Finance, Support
   - Rename "Add Reseller" button to "Add User"
   - Rename dialog title

2. **User Actions Dropdown** (ResellersList.tsx):
   - Add "Reset Password" option
   - Opens password reset dialog

3. **User Detail Dialog** (ResellerDetailDialog.tsx):
   - Add "Role" section showing current role with edit capability
   - Add "Reset Password" button/section
   - Allow role change via dropdown (super_admin only)

---

### Expected Behavior After Implementation

1. **Adding New Users:**
   - Super admin clicks "Add User"
   - Fills form including role selection
   - User is created with selected role

2. **Changing Existing User's Role:**
   - Open user detail dialog
   - Go to role/settings section
   - Change role from dropdown
   - Save changes

3. **Password Reset:**
   - From user list or detail dialog, click "Reset Password"
   - Enter new password (min 8 chars)
   - Confirm and submit
   - User receives notification (optional) or can use new password immediately

