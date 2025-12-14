# Soft Delete & User Deactivation Implementation Plan

## Current State Analysis

### Main App (gabaylakad-app)
**Login Flow:**
- `authController.ts` line 122: `login()` endpoint
- Checks: email exists → is_verified → password match → device_id assigned
- Does NOT check `is_active` status
- Returns JWT token valid for 10 minutes

**Auth Middleware:**
- `authMiddleware.ts`: Validates JWT token
- Does NOT check if user is deactivated or deleted

### Admin App (admin-gabaylakad)
**Current State:**
- Has `deactivateUser()` and `activateUser()` controllers (just added)
- Uses `COALESCE(u.is_active, 1)` in queries (temporary workaround)
- No delete functionality yet

---

## Implementation Strategy

### Phase 1: Database Schema Updates
**Add columns to `user` table:**
```sql
ALTER TABLE user ADD COLUMN is_active TINYINT(1) DEFAULT 1 AFTER is_verified;
ALTER TABLE user ADD COLUMN deleted_at DATETIME NULL AFTER is_active;
ALTER TABLE user ADD COLUMN restore_by DATETIME NULL AFTER deleted_at;
ALTER TABLE user ADD COLUMN deleted_by INT(11) NULL AFTER restore_by;
ALTER TABLE user ADD INDEX idx_deleted_at (deleted_at);
```

### Phase 2: Main App Updates

**2.1 Login Endpoint - Add User Status Check**
- File: `authController.ts` line 122 in `login()`
- Add validation:
  ```typescript
  // Check if user is deactivated
  if (user.is_active === 0) {
    return res.status(403).json({ 
      message: 'Your account has been deactivated. Contact administrator.' 
    });
  }
  // Check if user is deleted (archived)
  if (user.deleted_at !== null) {
    return res.status(410).json({ 
      message: 'Your account has been deleted. Restore within 30 days at admin panel.' 
    });
  }
  ```

**2.2 Auth Middleware - Prevent Deleted Users**
- File: `authMiddleware.ts`
- After JWT verification, add:
  ```typescript
  // Check if user account is active
  const [userRows] = await query('SELECT is_active, deleted_at FROM user WHERE user_id = ?', [decoded.userId]);
  if (userRows[0]?.is_active === 0) {
    return res.status(403).json({ message: 'Account deactivated' });
  }
  if (userRows[0]?.deleted_at !== null) {
    return res.status(410).json({ message: 'Account deleted' });
  }
  ```

### Phase 3: Admin App - User Deletion

**3.1 Add Delete Controller** 
- File: `adminUserController.ts`
- New function: `deleteUser()` - marks user for deletion
  ```typescript
  - Sets: deleted_at = NOW(), restore_by = NOW() + 30 days, deleted_by = adminUserId
  - Returns: success message with countdown timer
  ```

**3.2 Add Restore Controller**
- New function: `restoreUser()` - undeletes a user
  ```typescript
  - Clears: deleted_at = NULL, restore_by = NULL
  - Only allowed if restore_by > NOW()
  ```

**3.3 Add Permanent Delete Controller**
- New function: `permanentlyDeleteUser()` - hard delete
  ```typescript
  - Only allowed if user.deleted_at IS NOT NULL
  - Requires admin confirmation
  - Should archive related data (activity logs, device assignments)
  ```

**3.4 Update Frontend UI - Three User Tables**

Current: Active | Deactivated
New: Active | Deactivated | Archived

**Active Users Table:**
- Show: [VERIFY] [DEACTIVATE] [DELETE]

**Deactivated Users Table:**
- Show: [ACTIVATE]

**Archived Users Table (New):**
- Show: days_until_deletion, [RESTORE] [PERMANENTLY_DELETE]

### Phase 4: Background Job (Optional but Recommended)

**Create cleanup job:**
- File: `jobs/cleanupDeletedUsers.ts` (new)
- Runs daily via cron
- Permanently deletes users where `restore_by < NOW()`
- Logs deletion for audit

---

## Implementation Priority

**Must Have (Critical):**
1. ✅ Add database columns
2. ✅ Main app login check `is_active`
3. ✅ Admin app delete/restore endpoints
4. ✅ Frontend delete/restore buttons

**Should Have (Important):**
1. ⚠️ Auth middleware user status check
2. ⚠️ Archived users section in admin UI
3. ⚠️ Countdown timer display

**Nice to Have (Future):**
1. 🔄 Auto-delete background job
2. 🔄 Email notification before permanent deletion
3. 🔄 Audit log for deletions

---

## Files to Modify

### Main App
- `src/controllers/authController.ts` - Add status checks in login()
- `src/middleware/authMiddleware.ts` - Add status validation after JWT verify

### Admin App  
- `src/controllers/adminUserController.ts` - Add deleteUser, restoreUser, permanentlyDeleteUser
- `src/routes/adminRoutes.ts` - Add new delete/restore routes
- `frontend/src/pages/UserManagementPage.tsx` - Add archived section, new buttons
- `frontend/src/services/api.ts` - Add deleteUser, restoreUser API calls

---

## Validation Rules

**Delete User:**
- ✅ Cannot delete admin users (user_type = 'super_admin')
- ✅ Can only delete if deleted_by is system admin
- ✅ Must be within valid user_id range

**Restore User:**
- ✅ Only if deleted_at IS NOT NULL
- ✅ Only if restore_by > NOW()
- ✅ Cannot exceed 30 day window

**Permanently Delete:**
- ✅ Only if deleted_at IS NOT NULL
- ✅ Requires explicit admin confirmation
- ✅ Cannot restore after permanent deletion

---

## Testing Checklist

- [ ] Add column to database successfully
- [ ] Login fails with 403 for deactivated user
- [ ] Login fails with 410 for deleted user
- [ ] Delete button creates archive entry
- [ ] Restore button clears archive flags
- [ ] Countdown timer shows correct days remaining
- [ ] Permanent delete removes user record
- [ ] Archived users cannot appear in active lists
- [ ] Admin cannot be deleted

