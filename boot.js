/**
 * TESLA RADIX - HYPERION BOOTSTRAPPER
 * Self-Healing Dependency Manager & System Launcher
 * * Capability:
 * 1. Auto-detect missing node_modules
 * 2. Auto-run 'npm install' if dependencies are broken
 * 3. Smooth handoff to Genesis Core (index.js)
 */

import { spawn, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Warna konsol sederhana (tanpa modul chalk, karena belum tentu terinstall)
const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  cyan: "\x1b[36m"
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Daftar modul kritis yang wajib ada sebelum index.js menyala
const CRITICAL_MODULES = [
  'express', 
  '@whiskeysockets/baileys', 
  'pino', 
  'level', 
  'canvas'
];

/**
 * 1. DEPENDENCY HEALTH CHECK
 */
function checkDependencies() {
  console.clear();
  console.log(`${colors.cyan}${colors.bright}⟁ TESLA RADIX - HYPERION BOOTSTRAPPER ⟁${colors.reset}`);
  console.log(`${colors.yellow}Checking system integrity...${colors.reset}\n`);

  const nodeModulesPath = path.join(__dirname, 'node_modules');
  let missingModules = false;

  // Cek 1: Apakah folder node_modules ada?
  if (!fs.existsSync(nodeModulesPath)) {
    console.log(`${colors.red}[CRITICAL] node_modules not found!${colors.reset}`);
    missingModules = true;
  } else {
    // Cek 2: Apakah modul kritis ada?
    for (const mod of CRITICAL_MODULES) {
      // Handle scoped packages (e.g., @whiskeysockets/baileys)
      const modPath = path.join(nodeModulesPath, ...mod.split('/'));
      if (!fs.existsSync(modPath)) {
        console.log(`${colors.red}[MISSING] Module not detected: ${mod}${colors.reset}`);
        missingModules = true;
        break; // Satu hilang, instal ulang semua agar aman
      }
    }
  }

  return missingModules;
}

/**
 * 2. SELF-HEALING PROTOCOL
 */
function healSystem() {
  console.log(`\n${colors.yellow}${colors.bright}⚡ INITIATING SELF-HEALING PROTOCOL...${colors.reset}`);
  console.log(`${colors.cyan}Downloading and installing vital organs (dependencies). This may take a moment.${colors.reset}`);

  try {
    // Menjalankan npm install secara sinkron (blocking) agar selesai sebelum lanjut
    execSync('npm install', { stdio: 'inherit' });
    console.log(`\n${colors.green}✓ System Repaired Successfully.${colors.reset}`);
  } catch (error) {
    console.error(`\n${colors.red}☠️ SELF-HEALING FAILED: ${error.message}${colors.reset}`);
    console.log(`${colors.yellow}Please run 'npm install' manually.${colors.reset}`);
    process.exit(1);
  }
}

/**
 * 3. LAUNCH GENESIS CORE
 */
async function launchCore() {
  console.log(`\n${colors.green}✓ Integrity Verified. Launching Core...${colors.reset}\n`);

  // Import dinamis index.js sekarang aman dilakukan
  try {
    await import('./index.js');
  } catch (error) {
    // Tangkap error module not found yang mungkin terlewat
    if (error.code === 'ERR_MODULE_NOT_FOUND') {
      console.error(`${colors.red}runtime error: Module missing during import.${colors.reset}`);
      console.log(`${colors.yellow}Triggering emergency reinstall...${colors.reset}`);
      healSystem();
      // Coba restart proses ini
      const subprocess = spawn(process.argv[0], process.argv.slice(1), { stdio: 'inherit' });
      subprocess.on('close', (code) => process.exit(code));
    } else {
      console.error(`${colors.red}CORE FAILURE:${colors.reset}`, error);
    }
  }
}

// === MAIN EXECUTION FLOW ===
(async () => {
  const isDamaged = checkDependencies();

  if (isDamaged) {
    healSystem();
  }

  await launchCore();
})();