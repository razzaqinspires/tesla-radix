/**
 * TESLA RADIX v4.0 - Automatic Setup Script
 * Creates all necessary directories and files
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

console.log('🚀 TESLA RADIX v4.0 - Setup Script\n');

// Create directories
const directories = [
  'plugins',
  'database',
  'logs',
  'src',
  'src/core',
  'src/lib',
  'src/workers',
  'web',
  'web/public'
];

console.log('📁 Creating directories...');
directories.forEach(dir => {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    console.log(`  ✓ ${dir}/`);
  } else {
    console.log(`  ⊙ ${dir}/ (exists)`);
  }
});

// Create .gitignore
const gitignore = `
node_modules/
database/
logs/
*.log
tesla_radix_session/
instagram_session.json
.env
*.tmp
.DS_Store
`;

if (!existsSync('.gitignore')) {
  writeFileSync('.gitignore', gitignore.trim());
  console.log('\n✓ Created .gitignore');
}

// Create .env.example
const envExample = `
# TESLA RADIX Configuration
BOT_OWNER_NUMBER=6285123456789
BOT_PAIRING_NUMBER=6285123456789
NEWSLETTER_JID=120363406398388963@newsletter

# Instagram (Optional)
INSTAGRAM_USERNAME=
INSTAGRAM_PASSWORD=

# Web Server
WEB_PORT=3000
WEB_DOMAIN=

# Database
DB_PATH=./database
`;

if (!existsSync('.env.example')) {
  writeFileSync('.env.example', envExample.trim());
  console.log('✓ Created .env.example');
}

// Create README
const readme = `# TESLA RADIX v4.0

## Quick Start

1. Install dependencies:
\`\`\`bash
npm install
\`\`\`

2. Configure \`config.js\`:
- Set your owner number
- Set pairing number
- Configure newsletter JID

3. Run:
\`\`\`bash
npm start
\`\`\`

4. Scan QR or use pairing code

5. Test with: \`.menu\`

## Documentation

See \`README_v4.md\` for complete documentation.

## Features

- 🧠 AION Consciousness
- 🎮 Complete command system
- 🏆 Leveling & XP
- 🌐 Auto web interface
- 📊 Beautiful cards
- 🤖 Auto-learning
- 📸 Instagram integration

---

**TESLA RADIX v4.0** - Autonomous Meta-Cognitive Neural System
`;

if (!existsSync('README.md')) {
  writeFileSync('README.md', readme.trim());
  console.log('✓ Created README.md');
}

console.log('\n🎉 Setup complete!');
console.log('\n📋 Next steps:');
console.log('  1. Edit config.js (set owner number & pairing number)');
console.log('  2. Run: npm install');
console.log('  3. Run: npm start');
console.log('\n✨ Happy coding!');