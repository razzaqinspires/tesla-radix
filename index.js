/**
 * TESLA RADIX v4.5.0-Hyperion - GENESIS CORE
 * The spark that gives life to the machine.
 * Orchestrates: Database, Workers, Plugins, Web Server, and WhatsApp Connection.
 */

import { makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import express from 'express';
import localtunnel from 'localtunnel';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// INTERNAL MODULES (Reconstructed)
import config from './config.js';
import database, { initDatabase } from './src/lib/database.js';
import workerManager from './src/core/worker_bridge.js';
import PluginManager from './src/core/plugin_manager.js';
import { MessageHandler } from './src/handler.js';
import AION from './src/core/AION.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// GLOBAL STATE
let sock;
let isRestarting = false;

/**
 * 1. SYSTEM INITIALIZATION
 * Membangunkan organ-organ internal sebelum membuka mata (koneksi).
 */
const startSystem = async () => {
  console.clear();
  console.log(chalk.cyan.bold('⟁ TESLA RADIX - SYSTEM BOOT SEQUENCE ⟁'));
  console.log(chalk.gray('=========================================='));

  try {
    // A. Init Database (Memory)
    await initDatabase();
    
    // B. Init Workers (Nervous System)
    // Visual Worker (Canvas)
    if (config.workers.visual.enabled) {
      await workerManager.register('visual', './src/workers/visual.js', config.workers.visual);
      console.log(chalk.green('✓ [CORE] Visual Cortex Online'));
    }
    // Social Worker (Instagram)
    if (config.workers.social.enabled) {
      await workerManager.register('social', './src/workers/social.js', config.workers.social);
      console.log(chalk.green('✓ [CORE] Social Link Online'));
    }

    // C. Init Plugins (Cognition)
    await PluginManager.loadPlugins();

    // D. Init AION Consciousness (Soul)
    if (config.aion.enabled) {
      await AION.initialize();
    }

    // E. Init Web Server (Interface)
    if (config.web.enabled) {
      await startWebServer();
    }

    // F. Connect to WhatsApp (Senses)
    await connectToWhatsApp();

  } catch (error) {
    console.error(chalk.red.bold('☠️ FATAL BOOT ERROR:'), error);
    process.exit(1);
  }
};

/**
 * 2. WHATSAPP CONNECTION LOGIC
 * Menangani protokol Baileys
 */
const connectToWhatsApp = async () => {
  const { state, saveCreds } = await useMultiFileAuthState(config.bot.sessionName);
  const { version, isLatest } = await fetchLatestBaileysVersion();

  console.log(chalk.blue(`[WA] Core Version: ${version.join('.')} (Latest: ${isLatest})`));

  sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }), // Silent log agar bersih
    printQRInTerminal: !config.bot.pairingMode, // QR hanya jika tidak pairing code
    auth: state,
    browser: [config.system.name, 'Chrome', '4.5.0'],
    generateHighQualityLinkPreview: true,
    syncFullHistory: false, // Hemat RAM startup
    markOnlineOnConnect: true
  });

  // PAIRING CODE HANDLER
  if (config.bot.pairingMode && !sock.authState.creds.me && !sock.authState.creds.registered) {
    const phoneNumber = config.bot.pairingNumber.replace(/[^0-9]/g, '');
    
    if (!phoneNumber) {
      console.log(chalk.red('⚠️ Pairing Number not set in config.js!'));
    } else {
      setTimeout(async () => {
        try {
          const code = await sock.requestPairingCode(phoneNumber);
          console.log(chalk.yellow.bold('⟁ PAIRING CODE: '), chalk.white.bgBlack.bold(` ${code} `));
        } catch (err) {
          console.error('[WA] Failed to request pairing code:', err);
        }
      }, 3000);
    }
  }

  // EVENT HANDLERS
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === 'close') {
      const reason = new Boom(lastDisconnect?.error)?.output?.statusCode;
      
      let shouldReconnect = false;
      if (reason === DisconnectReason.badSession) {
        console.log(chalk.red('❌ Bad Session File - Delete session and scan again.'));
        process.exit(1);
      } else if (reason === DisconnectReason.connectionClosed) {
        console.log(chalk.yellow('⚠️ Connection closed, reconnecting...'));
        shouldReconnect = true;
      } else if (reason === DisconnectReason.connectionLost) {
        console.log(chalk.yellow('⚠️ Connection lost from server, reconnecting...'));
        shouldReconnect = true;
      } else if (reason === DisconnectReason.loggedOut) {
        console.log(chalk.red('❌ Device Logged Out, please rescan.'));
        process.exit(1);
      } else if (reason === DisconnectReason.restartRequired) {
        console.log(chalk.blue('ℹ️ Restart Required, restarting...'));
        shouldReconnect = true;
      } else {
        console.log(chalk.gray(`Unknown DisconnectReason: ${reason}|${connection}`));
        shouldReconnect = true;
      }

      if (shouldReconnect && !isRestarting) {
        connectToWhatsApp();
      }
    } else if (connection === 'open') {
      console.log(chalk.green.bold(`✓ [WA] CONNECTED: ${sock.user.id.split(':')[0]}`));
      
      // Kirim pesan startup ke owner (Opsional, tanda hidup)
      if (config.bot.ownerNumbers.length > 0) {
        // Uncomment baris bawah jika ingin notif saat bot nyala
        // const ownerJid = config.bot.ownerNumbers[0];
        // await sock.sendMessage(ownerJid, { text: `🤖 *${config.system.name} v${config.system.version}* is now ONLINE.` });
      }
    }
  });

  sock.ev.on('creds.update', saveCreds);

  // MESSAGE HANDLER
  const handler = new MessageHandler(sock);
  sock.ev.on('messages.upsert', async (upsert) => {
    if (upsert.type === 'notify') {
      await handler.handleMessage(upsert);
    }
  });
};

/**
 * 3. WEB SERVER & TUNNELING
 * Dashboard antarmuka & Webhook listener
 */
const startWebServer = async () => {
  const app = express();
  const port = config.web.port;

  app.use(express.json());

  // Basic Route
  app.get('/', (req, res) => {
    res.json({
      system: config.system.name,
      version: config.system.version,
      status: 'operational',
      aion: AION.getStatus()
    });
  });
  
  // Endpoint untuk Webhook eksternal (masa depan)
  app.post('/webhook', (req, res) => {
    console.log('[WEB] Webhook received:', req.body);
    res.sendStatus(200);
  });

  app.listen(port, async () => {
    console.log(chalk.green(`✓ [WEB] Server running on port ${port}`));
    
    if (config.web.autoTunnel) {
      try {
        const tunnel = await localtunnel({ port: port, subdomain: config.web.domain || undefined });
        console.log(chalk.cyan(`✓ [WEB] Public Tunnel: ${tunnel.url}`));
        
        tunnel.on('close', () => {
          console.log('[WEB] Tunnel closed');
        });
      } catch (err) {
        console.error('[WEB] Tunnel Error:', err.message);
      }
    }
  });
};

/**
 * 4. GRACEFUL SHUTDOWN
 * Menutup database dan worker dengan aman saat ditekan CTRL+C
 */
const shutdown = async (signal) => {
  console.log(chalk.yellow(`\n[CORE] Received ${signal}. Shutting down gracefully...`));
  isRestarting = true;

  try {
    // 1. Close Database
    await database.close();
    
    // 2. Kill Workers
    await workerManager.terminateAll();
    
    // 3. Save AION State
    if (config.aion.enabled) {
      await AION.save();
    }
    
    console.log(chalk.green('[CORE] Shutdown complete. Goodbye.'));
    process.exit(0);
  } catch (error) {
    console.error('[CORE] Error during shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Handle Uncaught Errors agar bot tidak mati mendadak
process.on('uncaughtException', (err) => {
  console.error(chalk.red.bold('💥 UNCAUGHT EXCEPTION:'), err);
});
process.on('unhandledRejection', (reason) => {
  console.error(chalk.red.bold('💥 UNHANDLED REJECTION:'), reason);
});

// START
startSystem();