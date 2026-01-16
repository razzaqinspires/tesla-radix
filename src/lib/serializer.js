/**
 * TESLA RADIX - Advanced Message Serializer
 * CRITICAL: JID Resolver with Priority Hierarchy
 */

import { jidDecode, jidNormalizedUser } from '@whiskeysockets/baileys';
import config from '../../config.js';

/**
 * Extract JID with STRICT priority hierarchy
 */
export const extractJID = (msg) => {
  if (!msg?.key) return null;

  const key = msg.key;
  let jid = null;

  if (key.remoteJidPn && !key.remoteJidPn.includes('@lid')) {
    jid = key.remoteJidPn;
  } else if (key.remoteJidAlt && !key.remoteJidAlt.includes('@lid')) {
    jid = key.remoteJidAlt;
  } else if (key.remoteJid) {
    jid = key.remoteJid;
  }

  if (!jid || jid === 'status@broadcast' || jid.includes('@lid')) {
    return null;
  }

  try {
    const decoded = jidDecode(jid);
    if (decoded?.user) {
      return jidNormalizedUser(jid);
    }
  } catch (e) {}

  return jid;
};

export const isGroup = (jid) => {
  return jid?.endsWith('@g.us') || false;
};

export const getSender = (msg) => {
  const jid = extractJID(msg);
  if (!jid) return null;

  if (isGroup(jid) && msg.key.participant) {
    return jidNormalizedUser(msg.key.participant);
  }
  return jid;
};

export const serializeMessage = async (msg, sock) => {
  if (!msg) return null;

  const jid = extractJID(msg);
  if (!jid) return null;

  const sender = getSender(msg);
  const isGroupMsg = isGroup(jid);
  const msgType = Object.keys(msg.message || {})[0];
  
  let content = null;
  let quoted = null;

  if (msg.message) {
    const msgContent = msg.message;

    if (msgContent.conversation) {
      content = msgContent.conversation;
    } else if (msgContent.extendedTextMessage) {
      content = msgContent.extendedTextMessage.text;
      if (msgContent.extendedTextMessage.contextInfo?.quotedMessage) {
        quoted = {
          id: msgContent.extendedTextMessage.contextInfo.stanzaId,
          participant: msgContent.extendedTextMessage.contextInfo.participant,
          message: msgContent.extendedTextMessage.contextInfo.quotedMessage
        };
      }
    } else if (msgContent.imageMessage?.caption) {
      content = msgContent.imageMessage.caption;
    } else if (msgContent.videoMessage?.caption) {
      content = msgContent.videoMessage.caption;
    } else if (msgContent.buttonsResponseMessage) {
      content = msgContent.buttonsResponseMessage.selectedButtonId;
    } else if (msgContent.listResponseMessage) {
      content = msgContent.listResponseMessage.singleSelectReply?.selectedRowId;
    } else if (msgContent.templateButtonReplyMessage) {
      content = msgContent.templateButtonReplyMessage.selectedId;
    }
  }

  const body = content || '';

  // Command Parsing
  const prefix = config.bot.prefix;
  const isCommand = body.startsWith(prefix);
  let command = null;
  let args = [];

  if (isCommand) {
    args = body.slice(prefix.length).trim().split(/\s+/);
    command = args.shift()?.toLowerCase();
  }

  const serialized = {
    // Core Identity (Standardized for Handler)
    chatJid: jid,
    senderJid: sender,
    messageId: msg.key.id,
    pushName: msg.pushName,
    
    // Original props
    jid,
    sender,
    isGroup: isGroupMsg,
    
    // Message data
    id: msg.key.id,
    fromMe: msg.key.fromMe || false,
    timestamp: msg.messageTimestamp,
    
    // Content
    type: msgType,
    body,
    quoted,
    
    // Command data
    isCommand,
    command,
    args,
    prefix,
    
    // Media flags
    isMedia: ['imageMessage', 'videoMessage', 'audioMessage', 'documentMessage', 'stickerMessage'].includes(msgType),
    
    // Original message
    raw: msg,
    
    // Methods
    async reply(text, options = {}) {
      return await sock.sendMessage(jid, { text, ...options }, { quoted: msg });
    },
    
    async react(emoji) {
      return await sock.sendMessage(jid, { react: { text: emoji, key: msg.key } });
    },
    
    async downloadMedia() {
      if (!this.isMedia) return null;
      try {
        const { downloadMediaMessage } = await import('@whiskeysockets/baileys');
        return await downloadMediaMessage(msg, 'buffer', {});
      } catch (error) {
        console.error('[SERIALIZER] Media download failed:', error);
        return null;
      }
    },
    
    async delete() {
      return await sock.sendMessage(jid, { delete: msg.key });
    }
  };

  return serialized;
};

export default { extractJID, isGroup, getSender, serializeMessage };