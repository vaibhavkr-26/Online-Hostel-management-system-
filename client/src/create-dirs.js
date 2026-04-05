const fs = require('fs');
const path = require('path');

const basePath = __dirname;

const directories = [
  'api',
  'components/Layout',
  'components/shared',
  'context',
  'hooks',
  'pages/auth',
  'pages/student',
  'pages/admin',
  'pages/warden'
];

console.log('Creating React project directory structure...\n');

directories.forEach(dir => {
  const fullPath = path.join(basePath, dir);
  try {
    fs.mkdirSync(fullPath, { recursive: true });
    console.log(`✓ Created: ${dir}`);
  } catch (err) {
    if (err.code === 'EEXIST') {
      console.log(`~ Already exists: ${dir}`);
    } else {
      console.error(`✗ Failed to create ${dir}: ${err.message}`);
    }
  }
});

console.log('\n✓ Directory structure created successfully!');
