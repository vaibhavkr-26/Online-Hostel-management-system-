# 🎓 STUDENT ROLE FIX GUIDE

## 🚨 Problem: Student Role Not Working

This guide will diagnose and fix all student authentication and access issues.

---

## Step 1: Run Diagnostic Tests

### Quick Test - Check Student Credentials
```bash
node test-student-auth.js
```

This will test:
- ✅ Student login with CSE2021001 / password123
- ✅ Student API endpoints accessibility
- ✅ Frontend routes working
- ✅ Database records exist

### Alternative - Manual Test
Try logging in at: http://localhost:5173/login/student
- **Roll No:** CSE2021001
- **Password:** password123

---

## Step 2: Fix Student Credentials (Most Common Issue)

The main issue is likely wrong student credentials in database.

### Fix 1: Update Student Credentials
```bash
node fix-student-credentials.js
```

This will:
- Delete old student (STU001) if it exists
- Create new student with correct credentials (CSE2021001)
- Verify the student can login

### Fix 2: Complete Database Reset (if needed)
```bash
node seed.js
```

---

## Step 3: Verify All Components

### Check 1: Backend Server Running
```bash
npm start
```

**Should show:**
```
✅ MongoDB connected: hostilerz_db
🚀 HOSTILERZ Server running on http://localhost:5000
```

### Check 2: Frontend Server Running
```bash
cd client
npm run dev
```

**Should show:**
```
  VITE v5.x.x  ready in XXX ms
  ➜  Local:   http://localhost:5173/
```

### Check 3: Student Routes Registered
The backend should have student routes registered in `server.js`:
```javascript
app.use("/api/student", studentRoutes);  // ✅ Line 121
```

### Check 4: Student Controller Methods
Student controller should have these methods:
- ✅ `getDashboard`
- ✅ `getProfile`
- ✅ `getFees` 
- ✅ `getComplaints`
- ✅ `getGatePasses`
- ✅ `getNotices`

---

## Step 4: Test Student Login Flow

### 1. Open Student Login Page
```
http://localhost:5173/login/student
```

### 2. Enter Credentials
```
Roll Number: CSE2021001
Password: password123
```

### 3. Expected Result After Login
- ✅ Redirected to: `http://localhost:5173/student`
- ✅ See student dashboard with widgets
- ✅ Sidebar shows student menu options
- ✅ No errors in browser console (F12)

### 4. Test Student Pages
Try accessing each page:
- `/student` - Dashboard ✅
- `/student/room` - Room info ✅
- `/student/fees` - Fee status ✅
- `/student/issues` - Complaints ✅
- `/student/gatepass` - Gate passes ✅
- `/student/notices` - Notices ✅
- `/student/profile` - Profile ✅

---

## Step 5: Common Issues & Fixes

### Issue 1: "Invalid credentials" on login

**Cause:** Student not in database or wrong password

**Fix:**
```bash
# Option A: Fix credentials only
node fix-student-credentials.js

# Option B: Full re-seed
node seed.js
```

**Verify:**
```bash
# Test login directly
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"identifier":"CSE2021001","password":"password123","role":"student"}'
```

Should return token and user info.

---

### Issue 2: Login works but gets "Access Denied" or redirected

**Cause:** Role-based routing issue

**Check:** Browser console (F12) for errors

**Common fixes:**
- Clear browser localStorage: `localStorage.clear()`
- Hard refresh: `Ctrl + Shift + R`
- Check user role in localStorage: `localStorage.getItem('user')`

---

### Issue 3: Student pages show 404 or blank

**Cause:** Frontend routes not loading or API endpoints missing

**Check:**
1. **Frontend routes** (`App.jsx` lines 56-70):
   ```javascript
   {
     path: '/student',
     element: <ProtectedRoute role="student"><Layout /></ProtectedRoute>,
     children: [
       { index: true, element: <StudentHome /> },
       // ... other routes
     ]
   }
   ```

2. **API endpoints** working:
   ```bash
   # Test with valid token
   curl -H "Authorization: Bearer YOUR_TOKEN" \
        http://localhost:5000/api/student/dashboard
   ```

---

### Issue 4: "Cannot read properties of undefined"

**Cause:** Student data not properly populated

**Fix:** Check student controller returns proper data structure:
```javascript
// Should return this structure:
{
  success: true,
  data: {
    student: { /* student info */ },
    room: { /* room info */ },
    stats: { /* statistics */ }
  }
}
```

---

### Issue 5: Student menu not showing or wrong layout

**Cause:** Layout component not detecting student role

**Check:** `Layout.jsx` should show student sidebar for student role

**Debug:**
1. Login as student
2. Open browser console
3. Check: `localStorage.getItem('user')`
4. Should show: `{"role": "student", ...}`

---

## Step 6: Verification Checklist

After fixes, verify all these work:

### Authentication ✓
- [ ] Can login with CSE2021001 / password123
- [ ] Gets redirected to `/student` after login
- [ ] Token stored in localStorage
- [ ] User data stored correctly

### Navigation ✓
- [ ] Student sidebar menu visible
- [ ] All student menu items clickable
- [ ] Can navigate between pages
- [ ] Logout button works

### API Access ✓
- [ ] Dashboard loads student data
- [ ] Room page shows room info
- [ ] Fees page shows fee status
- [ ] Issues page loads (even if empty)
- [ ] Notices page shows notices

### Browser Console Clean ✓
- [ ] No red errors in console (F12)
- [ ] No 401/403 API errors
- [ ] No "Cannot read properties" errors

---

## Step 7: Reset Everything (Nuclear Option)

If nothing else works:

```bash
# 1. Stop all servers
taskkill /F /IM node.exe

# 2. Clean database (if using local MongoDB)
# OR: Drop collections in MongoDB Atlas

# 3. Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
cd client
rm -rf node_modules package-lock.json
npm install
cd ..

# 4. Re-seed database
node seed.js

# 5. Start both servers
npm start
# (in new terminal)
cd client && npm run dev

# 6. Test login
```

---

## Debug Mode

If you need to debug step-by-step:

### 1. Enable Debug Logging
Add this to `studentController.js`:
```javascript
exports.getDashboard = async (req, res, next) => {
  console.log('🎓 Student dashboard request');
  console.log('  User ID:', req.user.id);
  console.log('  User Role:', req.user.role);
  // ... rest of method
};
```

### 2. Check Network Tab
1. Login as student
2. Press F12 → Network tab
3. Filter by "Fetch/XHR"
4. Navigate to student dashboard
5. Check API requests and responses

### 3. Check Student Database Record
```javascript
// In MongoDB or using mongo shell
db.users.findOne({roll_no: "CSE2021001"})
db.students.findOne({roll_no: "CSE2021001"})
```

---

## Success State

When everything works, you should see:

1. **Login:** CSE2021001 / password123 works
2. **Dashboard:** Student dashboard loads with data
3. **Navigation:** All student pages accessible
4. **Data:** Room, fees, issues show (even if empty)
5. **Console:** No errors in browser console

**The student role will be fully functional!** 🎉

---

**Need help?** Run `node test-student-auth.js` and share the output for specific guidance.