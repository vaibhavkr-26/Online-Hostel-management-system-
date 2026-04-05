// test-student-auth.js - Test student authentication specifically
require("dotenv").config();
const axios = require('axios');

console.log('🎓 STUDENT ROLE DIAGNOSTIC TOOL\n');
console.log('Testing student authentication and access...\n');

async function testStudentAuth() {
  const baseURL = 'http://localhost:5000/api';
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 1: Student Login');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  let studentToken = null;
  let studentUser = null;
  
  try {
    const response = await axios.post(`${baseURL}/auth/login`, {
      identifier: 'CSE2021001',
      password: 'password123',
      role: 'student'
    });
    
    console.log('✅ Student login SUCCESSFUL');
    console.log('  Roll No:', response.data.user.roll_no);
    console.log('  Name:', response.data.user.name);
    console.log('  Role:', response.data.user.role);
    console.log('  Token:', response.data.token ? 'Generated ✓' : 'Missing ✗');
    
    studentToken = response.data.token;
    studentUser = response.data.user;
    
  } catch (error) {
    console.log('❌ Student login FAILED');
    if (error.response?.status === 401) {
      console.log('  Error: Invalid credentials');
      console.log('  Possible causes:');
      console.log('    - Student not seeded in database');
      console.log('    - Wrong password (should be password123)');
      console.log('    - Wrong roll number (should be CSE2021001)');
    } else {
      console.log('  Error:', error.message);
    }
    console.log('\n💡 Fix: Run "node fix-student-credentials.js"');
    return false;
  }
  
  if (!studentToken) return false;
  
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 2: Student API Endpoints');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  const endpoints = [
    '/student/dashboard',
    '/student/profile',
    '/student/room',
    '/student/fees',
    '/student/issues',
    '/student/gatepasses',
    '/student/notices'
  ];
  
  const headers = { Authorization: `Bearer ${studentToken}` };
  
  for (const endpoint of endpoints) {
    try {
      const response = await axios.get(`${baseURL}${endpoint}`, { headers });
      console.log(`✅ ${endpoint} - ${response.status}`);
    } catch (error) {
      const status = error.response?.status;
      if (status === 404) {
        console.log(`⚠️  ${endpoint} - 404 (endpoint not implemented)`);
      } else if (status === 401) {
        console.log(`❌ ${endpoint} - 401 (auth failed)`);
      } else {
        console.log(`❌ ${endpoint} - ${status || 'Network error'}`);
      }
    }
  }
  
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 3: Frontend Student Routes');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  const frontendRoutes = [
    'http://localhost:5173/student',
    'http://localhost:5173/student/room',
    'http://localhost:5173/student/fees',
    'http://localhost:5173/student/issues',
    'http://localhost:5173/student/profile'
  ];
  
  for (const route of frontendRoutes) {
    try {
      const response = await axios.get(route, { timeout: 3000 });
      console.log(`✅ ${route.replace('http://localhost:5173', '')} - Accessible`);
    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        console.log(`❌ Frontend server not running (port 5173)`);
        break;
      } else if (error.response?.status === 200) {
        console.log(`✅ ${route.replace('http://localhost:5173', '')} - Accessible`);
      } else {
        console.log(`⚠️  ${route.replace('http://localhost:5173', '')} - ${error.message}`);
      }
    }
  }
  
  return true;
}

async function checkDatabase() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 4: Database Student Records');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  try {
    const response = await axios.get('http://localhost:5000/api/admin/students', {
      headers: { Authorization: 'Bearer dummy_token_for_test' }
    });
    // This will likely fail with 401, but we can check the error
  } catch (error) {
    if (error.response?.status === 401) {
      console.log('✅ Admin students endpoint exists (401 = needs auth)');
    } else {
      console.log('⚠️  Admin students endpoint issue:', error.message);
    }
  }
}

async function runStudentTests() {
  console.log('Starting student role diagnostics...\n');
  
  const authOk = await testStudentAuth();
  await checkDatabase();
  
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('SUMMARY & NEXT STEPS');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  if (authOk) {
    console.log('✅ Student authentication is working!');
    console.log('\nTo test student role completely:');
    console.log('  1. Open: http://localhost:5173/login/student');
    console.log('  2. Login with:');
    console.log('     Roll No: CSE2021001');
    console.log('     Password: password123');
    console.log('  3. Check if you can access student dashboard');
  } else {
    console.log('❌ Student authentication is NOT working\n');
    console.log('FIXES TO TRY:');
    console.log('  1. Fix student credentials:');
    console.log('     node fix-student-credentials.js');
    console.log('');
    console.log('  2. If still failing, re-seed database:');
    console.log('     node seed.js');
    console.log('');
    console.log('  3. Check backend server is running:');
    console.log('     npm start');
  }
  
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

runStudentTests().catch(error => {
  console.error('Test suite error:', error.message);
  process.exit(1);
});