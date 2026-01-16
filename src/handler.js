/**
 * TESLA RADIX - Sensory Cortex (Main Handler)
 * Translates Raw Protocols into Cognitive Signals
 * STATUS: FIXED (Added 'raw' property for Baileys compatibility)
 */

import { getContentType, jidNormalizedUser, downloadMediaMessage } from '@whiskeysockets/baileys';
import config from '../config.js';
import database from './lib/database.js';
import PluginManager from './core/plugin_manager.js';
import AION from './core/AION.js';

export class MessageHandler {
  constructor(sock) {
    this.sock = sock;
  }

  async handleMessage(upsert) {
    const { messages } = upsert;
    for (const message of messages) {
      try {
        await this.processSingleMessage(message);
      } catch (error) {
        console.error('[HANDLER] ❌ Critical Processing Error:', error);
      }
    }
  }

  async processSingleMessage(rawMessage) {
    if (!rawMessage.message) return;

    // 1. SERIALISASI
    const msg = await this.serialize(rawMessage);
    
    // 2. FILTER
    if (msg.isSelf && config.filters.ignoreOwnMessages) return;
    if (msg.chatJid === 'status@broadcast' && config.filters.ignoreBroadcast) return;
    
    // 3. DATABASE CHECK & GAMIFICATION
    await this.handleUserData(msg);
    this.logRequest(msg);

    // 4. COMMAND EXECUTION (Priority 1)
    if (msg.body.startsWith(config.bot.prefix)) {
      const isCommandExecuted = await PluginManager.executeCommand(msg, this.sock);
      return; // Stop flow jika command (sukses atau gagal)
    }

    // 5. AION CONSCIOUSNESS (Priority 2)
    const isMentioned = msg.mentions.includes(j(this.sock.user.id));
    const isReplyToBot = msg.quoted?.senderJid === j(this.sock.user.id);
    const isPrivate = !msg.isGroup;

    if (config.aion.enabled && (isMentioned || isReplyToBot || isPrivate)) {
      await this.sock.sendPresenceUpdate('composing', msg.chatJid);
      
      const result = await AION.process(msg, {
        sender: msg.pushName,
        chatId: msg.chatJid,
        isGroup: msg.isGroup
      });

      if (result && result.response && result.response.text) {
        await this.sock.sendMessage(msg.chatJid, { 
          text: result.response.text 
        }, { quoted: rawMessage });
        
        await this.addXp(msg.senderJid, config.leveling.xpPerAIResponse);
      }
    }
  }

  async serialize(m) {
    const proto = m.message;
    const type = getContentType(proto);
    const content = type === 'viewOnceMessage' ? proto[type].message : proto;
    const realType = getContentType(content);
    
    const isGroup = m.key.remoteJid.endsWith('@g.us');
    const sender = isGroup ? m.key.participant : m.key.remoteJid;
    
    let body = '';
    if (realType === 'conversation') body = content.conversation;
    else if (realType === 'imageMessage') body = content.imageMessage.caption;
    else if (realType === 'videoMessage') body = content.videoMessage.caption;
    else if (realType === 'extendedTextMessage') body = content.extendedTextMessage.text;
    
    const msg = {
      // PERBAIKAN UTAMA: Menyimpan objek asli untuk keperluan quoting
      raw: m, 
      
      key: m.key,
      id: m.key.id,
      chatJid: m.key.remoteJid,
      senderJid: j(sender),
      pushName: m.pushName || 'Unknown',
      fromMe: m.key.fromMe,
      isSelf: m.key.fromMe,
      isGroup,
      messageTimestamp: m.messageTimestamp,
      type: realType,
      body: body || '',
      command: body ? body.trim().split(' ')[0].slice(1) : '',
      args: body ? body.trim().split(' ').slice(1) : [],
      
      reply: async (text, options = {}) => {
        return this.sock.sendMessage(m.key.remoteJid, { text, ...options }, { quoted: m });
      },
      react: async (emoji) => {
        return this.sock.sendMessage(m.key.remoteJid, { react: { text: emoji, key: m.key } });
      },
      download: async () => {
        return downloadMediaMessage(m, 'buffer', {}, { 
          logger: console, 
          reuploadRequest: this.sock.updateMediaMessage 
        });
      },
      quoted: null,
      mentions: []
    };

    if (content[realType]?.contextInfo) {
      const ctx = content[realType].contextInfo;
      msg.mentions = ctx.mentionedJid || [];
      
      if (ctx.quotedMessage) {
        msg.quoted = {
          key: {
            remoteJid: m.key.remoteJid,
            fromMe: ctx.participant === j(this.sock.user.id),
            id: ctx.stanzaId,
            participant: ctx.participant
          },
          message: ctx.quotedMessage,
          senderJid: ctx.participant,
          body: ctx.quotedMessage.conversation || ctx.quotedMessage.extendedTextMessage?.text || ''
        };
      }
    }

    msg.isOwner = config.bot.ownerNumbers.includes(msg.senderJid);
    msg.isAdmin = isGroup ? await this.getAdminStatus(msg.chatJid, msg.senderJid) : false;
    msg.isBotAdmin = isGroup ? await this.getAdminStatus(msg.chatJid, j(this.sock.user.id)) : false;

    return msg;
  }

  async handleUserData(msg) {
    const userId = msg.senderJid;
    try {
      let user = await database.get(`user:${userId}`);
      if (!user) {
        user = {
          id: userId,
          name: msg.pushName,
          xp: 0,
          level: 0,
          commandsUsed: 0,
          joinedAt: Date.now()
        };
        await database.set(`user:${userId}`, user);
      }

      if (config.leveling.enabled) {
        await this.addXp(userId, config.leveling.xpPerMessage);
      }
    } catch (e) {
      console.error('[HANDLER] Database Error:', e);
    }
  }

  async addXp(userId, amount) {
    const user = await database.get(`user:${userId}`);
    if (!user) return;
    user.xp += amount;
    const nextLevelXp = (user.level + 1) * config.leveling.levelUpMultiplier;
    if (user.xp >= nextLevelXp) {
      user.level++;
      user.xp -= nextLevelXp;
    }
    await database.set(`user:${userId}`, user);
  }

  async getAdminStatus(chatJid, participantJid) {
    try {
      const metadata = await this.sock.groupMetadata(chatJid);
      const participant = metadata.participants.find(p => j(p.id) === participantJid);
      return (participant?.admin === 'admin' || participant?.admin === 'superadmin');
    } catch (e) {
      return false;
    }
  }

  logRequest(msg) {
    const context = msg.isGroup ? 'GROUP' : 'PRIVATE';
    const content = msg.body.length > 30 ? msg.body.substring(0, 30) + '...' : msg.body;
    console.log(`[MSG] ${context} | ${msg.pushName}: ${content}`);
  }
}

function j(jid) {
  return jidNormalizedUser(jid);
}