/**
 * TESLA RADIX - User Profile Module
 * STATUS: FIXED (Baileys 'quoted' compatibility)
 */

import workerBridge from '../src/core/worker_bridge.js';
import database from '../src/lib/database.js';
import config from '../config.js';

export default {
  name: 'profile',
  type: 'command',
  description: 'View your user profile and stats',
  category: 'user',
  aliases: ['me', 'myinfo', 'stats'],
  cooldown: 10000, 

  async execute(msg, sock) {
    // 1. Ambil data user
    let user = await database.get(`user:${msg.senderJid}`);

    if (!user) {
      if (config.registration?.enabled) {
         return await msg.reply(`⚠️ You are not registered yet.\n\nPlease type *${config.bot.prefix}register <name> <email>* to join.`);
      }
      user = {
        id: msg.senderJid,
        name: msg.pushName,
        level: 0,
        xp: 0,
        role: 'Guest'
      };
    }

    const nextLevelXp = (user.level + 1) * (config.leveling?.levelUpMultiplier || 1000);

    await msg.react('🖼️');

    try {
      // 2. Ambil Foto Profil (Handle Error Privasi)
      let profileBuffer = null;
      try {
        const ppUrl = await sock.profilePictureUrl(msg.senderJid, 'image');
        const response = await fetch(ppUrl);
        const arrayBuffer = await response.arrayBuffer();
        profileBuffer = Buffer.from(arrayBuffer);
      } catch (e) {
        profileBuffer = null;
      }

      // 3. Panggil Visual Worker
      let cardBuffer = null;
      try {
        const result = await workerBridge.execute('visual', 'profile_card', {
          name: user.name || msg.pushName,
          level: user.level,
          role: this.getRole(user.level), 
          xp: user.xp,
          nextLevelXp: nextLevelXp,
          profileImage: profileBuffer
        });
        
        if (result) {
            cardBuffer = Buffer.from(result);
        }
      } catch (workerError) {
        console.error('[PROFILE] Worker rendering failed:', workerError.message);
      }

      // 4. Susun Caption
      let caption = `👤 *USER PROFILE*\n\n`;
      caption += `📛 Name: ${user.name}\n`;
      caption += `🏷️ Role: ${this.getRole(user.level)}\n`;
      caption += `📶 Level: ${user.level}\n`;
      caption += `✨ XP: ${user.xp} / ${nextLevelXp}\n`;
      
      if (user.id) {
          const regData = await database.get(`${config.registration?.storagePrefix || 'registration:'}${msg.senderJid}`);
          if (regData) {
              caption += `🆔 ID: ${regData.id}\n`;
              caption += `📧 Email: ${regData.email || '-'}\n`;
              caption += `📅 Joined: ${new Date(regData.registeredAt).toLocaleDateString()}\n`;
          }
      }

      // 5. KIRIM HASIL
      if (cardBuffer) {
        // PERBAIKAN UTAMA: Gunakan msg.raw untuk quoted
        await sock.sendMessage(msg.chatJid, {
          image: cardBuffer,
          caption: caption
        }, { quoted: msg.raw }); 
      } else {
        // Fallback Text
        await sock.sendMessage(msg.chatJid, {
          text: caption + `\n_(Visual card unavailable)_`
        }, { quoted: msg.raw });
      }

    } catch (error) {
      console.error('[PROFILE] Critical Error:', error);
      await msg.reply('❌ Failed to load profile data.');
    }
  },

  getRole(level) {
    const roles = config.leveling?.rankRoles || [];
    const sortedRoles = [...roles].sort((a, b) => b.level - a.level);
    const match = sortedRoles.find(r => level >= r.level);
    return match ? match.role : 'Initiate';
  }
};