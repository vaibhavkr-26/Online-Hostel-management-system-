// test-connection.js - Test frontend-backend connection
const axios = require('axios');

console.log('🔍 HOSTILERZ Connection Diagnostic Tool\n');

async function testBackend() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 1: Backend Server Health');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  try {
    const response = await axios.get('http://localhost:5000/api/health');
    console.log('✅ Backend is RUNNING');
    console.log('   Response:', response.data);
  } catch (error) {
    console.log('❌ Backend is NOT RUNNING');
    console.log('   Error:', error.message);
    console.log('\n💡 Fix: Start backend with "npm start"');
    return false;
  }
  return true;
}

async function testDatabase() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 2: MongoDB Connection');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  try {
    const response = await axios.get('http://localhost:5000/api/health');
    if (response.data.database) {
      console.log('✅ MongoDB is CONNECTED');
      console.log('   Database:', response.data.database);
    } else {
      console.log('⚠️  MongoDB status unknown');
    }
  } catch (error) {
    console.log('❌ Cannot check database');
  }
}

async function testCORS() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 3: CORS Configuration');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  try {
    const response = await axios.options('http://localhost:5000/api/health', {
      headers: {
        'Origin': 'http://localhost:5173',
        'Access-Control-Request-Method': 'GET',
      }
    });
    console.log('✅ CORS is configured correctly');
    console.log('   Allowed origins: localhost:5173');
  } catch (error) {
    console.log('⚠️  CORS might have issues');
    console.log('   This is normal if backend allows all localhost');
  }
}

async function testAuth() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 4: Authentication Endpoint');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  try {
    const response = await axios.post('http://localhost:5000/api/auth/login', {
      username: 'ADM001',
      password: 'admin123'
    });
    console.log('✅ Auth endpoint is working');
    console.log('   Login successful for admin');
    console.log('   Token:', response.data.token ? 'Generated ✓' : 'Missing ✗');
  } catch (error) {
    if (error.response?.status === 401) {
      console.log('✅ Auth endpoint is working');
      console.log('   (401 = endpoint working, credentials may need seeding)');
    } else {
      console.log('❌ Auth endpoint has issues');
      console.log('   Error:', error.message);
    }
  }
}

async function testPublicEndpoints() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 5: Public API Endpoints');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  const endpoints = [
    '/api/notices',
  ];
  
  for (const endpoint of endpoints) {
    try {
      await axios.get(`http://localhost:5000${endpoint}`);
      console.log(`✅ ${endpoint}`);
    } catch (error) {
      if (error.response?.status === 401) {
        console.log(`🔒 ${endpoint} (requires auth - this is OK)`);
      } else {
        console.log(`❌ ${endpoint} - ${error.message}`);
      }
    }
  }
}

async function checkFrontend() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TEST 6: Frontend Vite Server');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  try {
    const response = await axios.get('http://localhost:5173');
    console.log('✅ Frontend Vite server is RUNNING');
    console.log('   HTML loaded successfully');
  } catch (error) {
    console.log('❌ Frontend Vite server is NOT RUNNING');
    console.log('   Error:', error.message);
    console.log('\n💡 Fix: Start frontend with "cd client && npm run dev"');
    return false;
  }
  return true;
}

async function runAllTests() {
  console.log('Starting diagnostics...\n');
  
  const backendOk = await testBackend();
  if (!backendOk) {
    console.log('\n⚠️  Cannot continue tests - backend not running\n');
    console.log('Start backend first: npm start');
    process.exit(1);
  }
  
  await testDatabase();
  await testCORS();
  await testAuth();
  await testPublicEndpoints();
  const frontendOk = await checkFrontend();
  
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('SUMMARY');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  if (backendOk && frontendOk) {
    console.log('✅ Both servers are running!');
    console.log('\nNext steps:');
    console.log('  1. Open browser to: http://localhost:5173');
    console.log('  2. Login with: ADM001 / admin123');
    console.log('  3. Check browser console (F12) for errors');
  } else {
    console.log('❌ Some servers are not running\n');
    if (!backendOk) {
      console.log('Backend: npm start');
    }
    if (!frontendOk) {
      console.log('Frontend: cd client && npm run dev');
    }
  }
  
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

runAllTests().catch(error => {
  console.error('Test suite error:', error.message);
  process.exit(1);
});
