/**
 * TESLA RADIX - System Maintenance & Cleanup Tool
 * RUN WITH: npm run maintenance
 * * Capability:
 * 1. Hard Reset Session (Re-scan QR)
 * 2. Wipe Database (Memory Reset)
 * 3. Clear Logs (Disk Space Optimization)
 */

import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';

// Dynamic Import for Chalk (ESM workaround)
const chalk = {
  red: (text) => `\x1b[31m${text}\x1b[0m`,
  green: (text) => `\x1b[32m${text}\x1b[0m`,
  yellow: (text) => `\x1b[33m${text}\x1b[0m`,
  cyan: (text) => `\x1b[36m${text}\x1b[0m`,
  bold: (text) => `\x1b[1m${text}\x1b[0m`
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = process.cwd();

const paths = {
  session: path.join(rootDir, 'session'),
  database: path.join(rootDir, 'database'),
  logs: path.join(rootDir, 'logs')
};

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const clearConsole = () => {
  console.clear();
  console.log(chalk.cyan(chalk.bold('⟁ TESLA RADIX - MAINTENANCE CONSOLE ⟁')));
  console.log(chalk.yellow('========================================='));
};

const deleteFolder = (folderPath) => {
  if (fs.existsSync(folderPath)) {
    fs.rmSync(folderPath, { recursive: true, force: true });
    console.log(chalk.green(`✓ Deleted: ${folderPath}`));
  } else {
    console.log(chalk.yellow(`ℹ️ Not Found: ${folderPath}`));
  }
};

const menu = () => {
  clearConsole();
  console.log(`
  [1] ${chalk.red('Hard Reset Session')} (Requires Re-scan QR)
  [2] ${chalk.red('Wipe Database')} (Clears All Memory/XP)
  [3] ${chalk.yellow('Clear System Logs')} (Frees Disk Space)
  [4] ${chalk.red('FACTORY RESET')} (All of the above)
  [0] Exit
  `);
  
  rl.question(chalk.bold('Select Option > '), (answer) => {
    switch (answer.trim()) {
      case '1':
        confirmAction('RESET SESSION? Bot will logout.', () => {
          deleteFolder(paths.session);
          exit();
        });
        break;
      case '2':
        confirmAction('WIPE DATABASE? All XP, Level, Memory will be lost.', () => {
          deleteFolder(paths.database);
          exit();
        });
        break;
      case '3':
        deleteFolder(paths.logs);
        // Recreate logs folder
        if (!fs.existsSync(paths.logs)) fs.mkdirSync(paths.logs);
        exit();
        break;
      case '4':
        confirmAction('FACTORY RESET? THIS CANNOT BE UNDONE.', () => {
          deleteFolder(paths.session);
          deleteFolder(paths.database);
          deleteFolder(paths.logs);
          if (!fs.existsSync(paths.logs)) fs.mkdirSync(paths.logs);
          exit();
        });
        break;
      case '0':
        console.log('Exiting...');
        process.exit(0);
        break;
      default:
        menu();
    }
  });
};

const confirmAction = (message, callback) => {
  console.log(chalk.red.bold(`\n⚠️  WARNING: ${message}`));
  rl.question('Type "YES" to confirm: ', (input) => {
    if (input.trim() === 'YES') {
      callback();
    } else {
      console.log(chalk.green('Action Cancelled.'));
      setTimeout(menu, 1000);
    }
  });
};

const exit = () => {
  console.log(chalk.green('\n✓ Maintenance Complete.'));
  console.log('You can now run: ' + chalk.cyan('npm start'));
  rl.close();
  process.exit(0);
};

// Start
menu();