/**
 * TESLA RADIX - Core Class
 * OOP Architecture extending EventEmitter
 * Handles WhatsApp connection, pairing, and event management
 */

import { EventEmitter } from 'events';
import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  Browsers,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import config from '../../config.js';

class TeslaRadix extends EventEmitter {
  constructor(options = {}) {
    super();
    
    // Merge provided options with default config
    this.config = { ...config, ...options };
    this.sock = null;
    this.authState = null;
    this.isReady = false;
    this.qrRetries = 0;
    this.maxQrRetries = 5;
    
    // Connection state
    this.connectionState = {
      connection: 'close',
      lastDisconnect: null,
      isNewLogin: false
    };
  }

  /**
   * Initialize the bot
   */
  async init() {
    try {
      console.log('\n╔═══════════════════════════════════════╗');
      console.log('║          TESLA RADIX v1.0.0           ║');
      console.log('║   Autonomous Neural WhatsApp System   ║');
      console.log('╚═══════════════════════════════════════╝\n');

      // Initialize auth state
      // Use the SESSION_PATH we ensured exists in index.js
      this.authState = await useMultiFileAuthState(this.config.SESSION_PATH);

      await this.connect();
      
    } catch (error) {
      console.error('[TESLA_RADIX] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Connect to WhatsApp
   */
  async connect() {
    try {
      // Get latest Baileys version
      const { version } = await fetchLatestBaileysVersion();
      
      // Determine Log Level safely
      const logLevel = this.config.logging?.level || 'info';

      // Create socket
      this.sock = makeWASocket({
        version,
        auth: this.authState.state,
        logger: pino({ level: logLevel }), // FIXED: Use safe variable
        printQRInTerminal: false, // We handle QR manually
        browser: Browsers.ubuntu('Chrome'),
        ...(this.config.CONNECTION || {}) // FIXED: Safety check for CONNECTION object
      });
      
      // Bind event listeners
      this.bindEvents();
      
      console.log('[TESLA_RADIX] Socket created, waiting for connection...');
      
    } catch (error) {
      console.error('[TESLA_RADIX] Connection failed:', error);
      throw error;
    }
  }

  /**
   * Bind WhatsApp events
   */
  bindEvents() {
    // Connection updates
    this.sock.ev.on('connection.update', async (update) => {
      await this.handleConnectionUpdate(update);
    });

    // Credentials update
    this.sock.ev.on('creds.update', this.authState.saveCreds);

    // Messages
    this.sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type === 'notify') {
        for (const msg of messages) {
          this.emit('message', msg);
        }
      }
    });

    // Message updates (reactions, edits, deletes)
    this.sock.ev.on('messages.update', (updates) => {
      this.emit('message.update', updates);
    });

    // Message reactions
    this.sock.ev.on('messages.reaction', (reactions) => {
      this.emit('message.reaction', reactions);
    });

    // Group updates
    this.sock.ev.on('groups.update', (updates) => {
      for (const update of updates) {
        this.emit('group.update', update);
      }
    });

    // Group participant updates
    this.sock.ev.on('group-participants.update', (update) => {
      this.emit('group.participant', update);
    });

    // Presence updates
    this.sock.ev.on('presence.update', (update) => {
      this.emit('presence.update', update);
    });

    // Call events - ANTI-CALL FEATURE
    this.sock.ev.on('call', async (calls) => {
      if (this.config.antiCall?.enabled) { // FIXED: Check correct config path
        for (const call of calls) {
          await this.rejectCall(call);
        }
      }
      this.emit('call', calls);
    });

    // Contacts update
    this.sock.ev.on('contacts.update', (updates) => {
      this.emit('contacts.update', updates);
    });

    // Chats update
    this.sock.ev.on('chats.update', (updates) => {
      this.emit('chats.update', updates);
    });
  }

  /**
   * Handle connection updates
   */
  async handleConnectionUpdate(update) {
    const { connection, lastDisconnect, qr, isNewLogin } = update;

    // Update state
    this.connectionState = {
      connection,
      lastDisconnect,
      isNewLogin: isNewLogin || false
    };

    // Handle QR code
    if (qr) {
      this.qrRetries++;
      
      if (this.qrRetries > this.maxQrRetries) {
        console.error('[TESLA_RADIX] Max QR retries reached. Restarting...');
        await this.reconnect();
        return;
      }

      console.log(`[TESLA_RADIX] QR Code (${this.qrRetries}/${this.maxQrRetries}):`);
      qrcode.generate(qr, { small: true });
      
      this.emit('qr', qr);
    }

    // Handle connection states
    if (connection === 'open') {
      this.isReady = true;
      this.qrRetries = 0;
      
      const user = this.sock.user;
      console.log(`\n[TESLA_RADIX] ✓ Connected as: ${user.name || user.id}`);
      console.log(`[TESLA_RADIX] ✓ JID: ${user.id}`);
      console.log(`[TESLA_RADIX] ✓ System ready\n`);
      
      this.emit('ready', user);
    }

    if (connection === 'close') {
      this.isReady = false;
      
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

      console.log(`[TESLA_RADIX] Connection closed. Code: ${statusCode}`);
      
      if (shouldReconnect) {
        console.log('[TESLA_RADIX] Reconnecting...');
        await this.reconnect();
      } else {
        console.log('[TESLA_RADIX] Logged out. Please delete session and restart.');
        this.emit('logged.out');
      }
    }

    if (connection === 'connecting') {
      console.log('[TESLA_RADIX] Connecting...');
    }
  }

  /**
   * Auto-reject calls (ANTI-CALL feature)
   */
  async rejectCall(call) {
    try {
      await this.sock.rejectCall(call.id, call.from);
      console.log(`[TESLA_RADIX] ✓ Call rejected from: ${call.from}`);
      
      // Send notification to caller
      const rejectMessage = this.config.antiCall?.rejectMessage || 'Calls not supported.';
      await this.sock.sendMessage(call.from, {
        text: rejectMessage
      });
      
    } catch (error) {
      console.error('[TESLA_RADIX] Failed to reject call:', error);
    }
  }

  /**
   * Reconnect to WhatsApp
   */
  async reconnect() {
    if (this.sock) {
      this.sock.ev.removeAllListeners();
      // Only close if ws exists and is open/closing
      if (this.sock.ws) {
          try { this.sock.ws.close(); } catch(e) {}
      }
    }
    
    // Wait before reconnecting
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    await this.connect();
  }

  /**
   * Send message
   */
  async sendMessage(jid, content, options = {}) {
    try {
      return await this.sock.sendMessage(jid, content, options);
    } catch (error) {
      console.error('[TESLA_RADIX] Send message failed:', error);
      throw error;
    }
  }

  /**
   * Get group metadata
   */
  async getGroupMetadata(jid) {
    try {
      return await this.sock.groupMetadata(jid);
    } catch (error) {
      console.error('[TESLA_RADIX] Get group metadata failed:', error);
      return null;
    }
  }

  /**
   * Get profile picture
   */
  async getProfilePicture(jid) {
    try {
      return await this.sock.profilePictureUrl(jid, 'image');
    } catch (error) {
      return null;
    }
  }

  /**
   * Update presence (typing, recording, etc.)
   */
  async updatePresence(jid, presence) {
    try {
      await this.sock.sendPresenceUpdate(presence, jid);
    } catch (error) {
      console.error('[TESLA_RADIX] Update presence failed:', error);
    }
  }

  /**
   * Download media message
   */
  async downloadMedia(message) {
    try {
      const { downloadMediaMessage } = await import('@whiskeysockets/baileys');
      return await downloadMediaMessage(message, 'buffer', {});
    } catch (error) {
      console.error('[TESLA_RADIX] Download media failed:', error);
      return null;
    }
  }

  /**
   * Block user
   */
  async blockUser(jid) {
    try {
      await this.sock.updateBlockStatus(jid, 'block');
      console.log(`[TESLA_RADIX] ✓ User blocked: ${jid}`);
    } catch (error) {
      console.error('[TESLA_RADIX] Block user failed:', error);
    }
  }

  /**
   * Unblock user
   */
  async unblockUser(jid) {
    try {
      await this.sock.updateBlockStatus(jid, 'unblock');
      console.log(`[TESLA_RADIX] ✓ User unblocked: ${jid}`);
    } catch (error) {
      console.error('[TESLA_RADIX] Unblock user failed:', error);
    }
  }

  /**
   * Get connection state
   */
  getState() {
    return {
      isReady: this.isReady,
      connection: this.connectionState.connection,
      user: this.sock?.user
    };
  }

  /**
   * Graceful shutdown
   */
  async shutdown() {
    console.log('[TESLA_RADIX] Shutting down...');
    
    this.isReady = false;
    
    if (this.sock) {
      this.sock.ev.removeAllListeners();
      try {
          if (this.sock.ws) this.sock.ws.close();
      } catch(e) {}
    }
    
    this.removeAllListeners();
    
    console.log('[TESLA_RADIX] ✓ Shutdown complete');
  }
}

export default TeslaRadix;