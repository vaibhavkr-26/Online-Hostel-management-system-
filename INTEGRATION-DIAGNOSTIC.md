# 🔧 Frontend-Backend Integration Diagnostic Guide

## 🚨 Problem: Frontend and Backend Not Working Correctly

This guide will help you diagnose and fix integration issues.

---

## Step 1: Run the Diagnostic Tool

```bash
node test-connection.js
```

This will check:
- ✅ Backend server running (port 5000)
- ✅ MongoDB connected
- ✅ CORS configured
- ✅ Auth endpoints working
- ✅ Frontend server running (port 5173)

---

## Step 2: Check Both Servers Are Running

You need **TWO** terminal windows:

### Terminal 1: Backend Server
```bash
npm start
```

**Expected output:**
```
✅ MongoDB connected: hostilerz_db
🚀 HOSTILERZ Server running on http://localhost:5000
```

**Common Issues:**

❌ **"MongoDB connection failed"**
- Check `.env` file has correct `MONGODB_URI`
- Check MongoDB Atlas allows your IP
- Check internet connection

❌ **"Port 5000 already in use"**
```bash
# Windows: Kill process on port 5000
netstat -ano | findstr :5000
taskkill /F /PID <PID_NUMBER>
```

❌ **"Cannot find module"**
```bash
npm install
```

---

### Terminal 2: Frontend Server (Vite)
```bash
cd client
npm run dev
```

**Expected output:**
```
  VITE v5.x.x  ready in XXX ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

**Common Issues:**

❌ **"Cannot find module"**
```bash
cd client
npm install
```

❌ **"Port 5173 already in use"**
```bash
# Windows: Kill process on port 5173
netstat -ano | findstr :5173
taskkill /F /PID <PID_NUMBER>
```

❌ **Build errors**
- Check the error message in terminal
- Often fixed by deleting node_modules:
```bash
cd client
rm -rf node_modules package-lock.json
npm install
npm run dev
```

---

## Step 3: Verify Configuration

### Check 1: Vite Proxy Configuration
File: `client/vite.config.js`

Should have:
```javascript
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
```

### Check 2: Backend CORS
File: `.env`

Should have:
```
CLIENT_URL=http://localhost:3000,http://localhost:5173
```

### Check 3: API Base URL
File: `client/src/api/axios.js`

Should have:
```javascript
const API_URL = import.meta.env.VITE_API_URL || '/api';
```

This means:
- In development (Vite dev server): Uses proxy → `/api` → `http://localhost:5000/api`
- In production: Uses full URL from environment variable

---

## Step 4: Test in Browser

1. **Open Developer Tools**
   - Press `F12`
   - Go to "Console" tab

2. **Go to the App**
   - Navigate to: `http://localhost:5173`
   - You should see the login page

3. **Check for Errors**
   - Look for red errors in console
   - Common errors and fixes:

**Error: "Failed to fetch"**
- Backend not running → Start with `npm start`
- Wrong port → Check backend running on 5000

**Error: "Network Error"**
- CORS issue → Check `.env` has `CLIENT_URL=http://localhost:5173`
- Proxy not working → Restart Vite dev server

**Error: "401 Unauthorized"**
- Token expired → Login again
- Auth middleware issue → Check backend logs

**Error: "404 Not Found"**
- Route doesn't exist → Check API endpoint spelling
- Backend route not registered → Check `server.js` route registration

---

## Step 5: Test API Directly

Open browser to: `http://localhost:5000/api/health`

**Should see:**
```json
{
  "success": true,
  "message": "HOSTILERZ API is running",
  "timestamp": "2024-11-..."
}
```

**If you see this → Backend is working!**

---

## Step 6: Common Integration Issues & Fixes

### Issue 1: API Calls Return 404

**Symptom:** Frontend makes request, backend returns 404

**Diagnosis:**
1. Check browser Network tab (F12 → Network)
2. Find the failed request
3. Check the URL

**Common causes:**
- Wrong endpoint: `/api/admin/student` vs `/api/admin/students`
- Route not registered in `server.js`
- Missing route handler in controller

**Fix:** Check `server.js` lines 120-125 for route registration

---

### Issue 2: CORS Errors

**Symptom:** "Access to fetch...has been blocked by CORS policy"

**Fix:**
1. Check backend console for CORS errors
2. Verify `.env` has: `CLIENT_URL=http://localhost:5173`
3. Restart backend server
4. Clear browser cache

---

### Issue 3: Data Not Loading

**Symptom:** Pages show mock data or loading forever

**Diagnosis:**
1. Open browser console
2. Go to Network tab
3. Filter by "Fetch/XHR"
4. Click on the page that should load data
5. Check if API request is made
6. Check response status and body

**Common causes:**
- API endpoint wrong
- Backend not returning data in expected format
- Frontend expecting different data structure

**Fix:** Check the API response format matches frontend expectations

---

### Issue 4: Authentication Not Working

**Symptom:** Can't login or get 401 errors

**Diagnosis:**
```bash
# Test login directly
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"ADM001","password":"admin123"}'
```

**Should return:**
```json
{
  "success": true,
  "token": "eyJ...",
  "user": { "id": "...", "role": "admin" }
}
```

**Common causes:**
- No users in database → Run `node seed.js`
- Wrong credentials
- JWT_SECRET not set in `.env`

**Fix:**
```bash
# Seed database with test users
node seed.js
```

---

## Step 7: Complete Reset (Nuclear Option)

If nothing works, do a complete reset:

```bash
# 1. Stop all servers
taskkill /F /IM node.exe

# 2. Clean everything
rm -rf node_modules package-lock.json
cd client
rm -rf node_modules package-lock.json
cd ..

# 3. Reinstall everything
npm install
cd client
npm install
cd ..

# 4. Start fresh
# Terminal 1:
npm start

# Terminal 2:
cd client
npm run dev
```

---

## ✅ Verification Checklist

After setup, verify:

- [ ] Backend terminal shows "Server running on port 5000"
- [ ] Backend terminal shows "MongoDB connected"
- [ ] Frontend terminal shows "ready in XXXms"
- [ ] Frontend terminal shows "Local: http://localhost:5173"
- [ ] Browser can access http://localhost:5000/api/health
- [ ] Browser can access http://localhost:5173
- [ ] Login page loads without console errors
- [ ] Can login with ADM001 / admin123
- [ ] Dashboard loads after login
- [ ] No red errors in browser console

---

## 📊 Architecture Overview

```
┌─────────────────────────────────────────┐
│  Browser (http://localhost:5173)       │
│  ┌───────────────────────────────────┐ │
│  │  React App (Vite Dev Server)      │ │
│  │  - Shows UI                       │ │
│  │  - Makes API calls to /api/*      │ │
│  └───────────────┬───────────────────┘ │
└──────────────────┼─────────────────────┘
                   │ Vite Proxy
                   ▼
┌─────────────────────────────────────────┐
│  Backend (http://localhost:5000)       │
│  ┌───────────────────────────────────┐ │
│  │  Express Server                   │ │
│  │  - Handles /api/* routes          │ │
│  │  - Connects to MongoDB            │ │
│  │  - Returns JSON data              │ │
│  └───────────────┬───────────────────┘ │
└──────────────────┼─────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│  MongoDB Atlas (Cloud Database)        │
│  - Stores all data                     │
│  - Students, fees, rooms, etc.         │
└─────────────────────────────────────────┘
```

**Request Flow:**
1. User clicks button in React app
2. React makes API call: `api.get('/admin/students')`
3. Axios adds `/api` prefix → `/api/admin/students`
4. Vite proxy forwards to backend: `http://localhost:5000/api/admin/students`
5. Express router handles request
6. Controller queries MongoDB
7. Backend sends JSON response
8. React receives data and updates UI

---

**Need more help?** Run `node test-connection.js` and share the output!
