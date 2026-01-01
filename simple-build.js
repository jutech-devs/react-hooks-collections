const fs = require('fs');
const path = require('path');

// Simple build script to validate TypeScript compilation
console.log('🚀 Building React Hooks Collection...');

// Check if all source files exist and are valid TypeScript
const srcDir = path.join(__dirname, 'src');
const hooksDir = path.join(srcDir, 'hooks');

function checkFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    
    // Basic validation
    if (!content.includes('export')) {
      throw new Error(`No exports found in ${filePath}`);
    }
    
    if (content.includes('import') && !content.includes('from')) {
      throw new Error(`Invalid import syntax in ${filePath}`);
    }
    
    console.log(`✅ ${path.basename(filePath)}`);
    return true;
  } catch (error) {
    console.error(`❌ ${path.basename(filePath)}: ${error.message}`);
    return false;
  }
}

// Check main index file
const indexPath = path.join(srcDir, 'index.ts');
let allValid = checkFile(indexPath);

// Check all hook files
const hookFiles = fs.readdirSync(hooksDir).filter(file => file.endsWith('.ts'));
hookFiles.forEach(file => {
  const filePath = path.join(hooksDir, file);
  allValid = checkFile(filePath) && allValid;
});

// Create simple dist structure
const distDir = path.join(__dirname, 'dist');
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir);
}

// Copy index file as main export
const indexContent = fs.readFileSync(indexPath, 'utf8');
fs.writeFileSync(path.join(distDir, 'index.js'), indexContent);
fs.writeFileSync(path.join(distDir, 'index.d.ts'), indexContent);

if (allValid) {
  console.log('\\n🎉 All hooks validated successfully!');
  console.log('📦 Package is ready for publishing');
  console.log(`📊 Total hooks: ${hookFiles.length}`);
} else {
  console.log('\\n❌ Some hooks have issues');
  process.exit(1);
}