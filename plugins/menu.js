/**
 * TESLA RADIX v4.0 - Menu Plugin
 * FIXED: Buffer conversion & Validation to prevent Baileys crash
 */

import workerBridge from '../src/core/worker_bridge.js';
import database from '../src/lib/database.js';
import AION from '../src/core/AION.js';
import config from '../config.js';

export default {
  name: 'menu',
  type: 'command',
  description: 'Display command menu with beautiful card',
  category: 'general',
  aliases: ['help', 'commands'],
  usage: 'menu',
  minArgs: 0,
  cooldown: 5000,
  
  async execute(msg, sock, pluginManager) {
    await msg.react('📋');
    
    try {
      // 1. Get all commands (Filter & Sort)
      const commands = Array.from(pluginManager.commands.entries())
        .filter(([name, cmd]) => {
          if (cmd.hidden) return false;
          if (cmd.aliases && cmd.aliases.includes(name)) return false;
          return true;
        })
        .sort((a, b) => a[0].localeCompare(b[0]));

      // 2. Map Commands to Categories
      const categories = new Map();
      for (const [name, cmd] of commands) {
        const category = cmd.category || 'general';
        if (!categories.has(category)) {
          categories.set(category, []);
        }
        // ONLY send primitive data, not functions
        categories.get(category).push({ 
          name, 
          usage: cmd.usage,
          description: cmd.description
        });
      }

      // 3. Get User & System Stats
      const userJid = msg.senderJid;
      const userStats = await this.getUserStats(userJid);
      const topCommands = await this.getTopCommands();
      const aiResponses = await this.getTotalAIResponses();

      // 4. Generate Menu Card via Visual Worker
      // Mengirim Array.from(categories) agar aman diserialisasi
      const rawMenuCard = await workerBridge.execute('visual', 'menu_card', {
        categories: Array.from(categories.entries()),
        userStats,
        topCommands,
        prefix: config.bot.prefix,
        systemInfo: {
          name: config.system.name,
          version: config.system.version,
          consciousness: AION.consciousness.score
        }
      });

      // [CRITICAL FIX] Ensure result is a valid Buffer
      if (!rawMenuCard) {
        throw new Error('Visual worker returned empty result');
      }
      const menuCard = Buffer.from(rawMenuCard);

      // 5. Build Caption
      let caption = `🤖 *${config.system.name} v${config.system.version}*\n\n`;
      caption += `👤 *User: ${msg.pushName}*\n`;
      caption += `🏆 Level: ${userStats.level} (${userStats.role})\n`;
      caption += `⭐ XP: ${userStats.xp}/${userStats.nextLevelXp}\n`;
      caption += `🎯 Rank: #${userStats.rank}\n\n`;
      
      caption += `📊 *Statistics:*\n`;
      caption += `├─ Total Commands: ${commands.length}\n`;
      caption += `├─ Top Hit: ${topCommands[0]?.name || 'N/A'} (${topCommands[0]?.count || 0}×)\n`;
      caption += `└─ AI Responses: ${aiResponses}\n\n`;

      let lineNumber = 1;
      for (const [category, cmds] of categories) {
        caption += `📂 *${category.toUpperCase()}* (${cmds.length})\n`;
        for (const cmd of cmds) {
          const usage = cmd.usage || cmd.name;
          caption += `   [${lineNumber++}] ${config.bot.prefix}${usage}\n`;
        }
        caption += '\n';
      }

      caption += `💡 Use ${config.bot.prefix}help <command> for details\n`;
      caption += `🧠 AION Consciousness: ${(AION.consciousness.score * 100).toFixed(1)}%`;

      // 6. Send Result
      await sock.sendMessage(msg.chatJid, {
        image: menuCard,
        caption
      });

      // 7. Update Usage Stats
      await this.incrementCommandUsage('menu');

    } catch (error) {
      console.error('Menu error:', error);
      await msg.reply(`❌ Error generating menu: ${error.message}`);
    }
  },

  async getUserStats(jid) {
    const userData = await database.get(`user:${jid}`) || {
      xp: 0,
      level: 1,
      commandsUsed: 0
    };

    const level = userData.level || 1;
    const nextLevelXp = level * config.leveling.levelUpMultiplier;
    const role = this.getRoleForLevel(level);
    const rank = await this.getUserRank(jid);

    return {
      ...userData,
      nextLevelXp,
      role: role.role,
      roleColor: role.color,
      rank
    };
  },

  getRoleForLevel(level) {
    const roles = config.leveling.rankRoles;
    for (let i = roles.length - 1; i >= 0; i--) {
      if (level >= roles[i].level) {
        return roles[i];
      }
    }
    return roles[0];
  },

  async getUserRank(jid) {
    const allUsers = await database.getByPrefix('user:');
    const sorted = allUsers
      .map(u => ({ jid: u.key.replace('user:', ''), ...u.value }))
      .sort((a, b) => {
        if (b.level !== a.level) return b.level - a.level;
        return (b.xp || 0) - (a.xp || 0);
      });

    const rank = sorted.findIndex(u => u.jid === jid);
    return rank >= 0 ? rank + 1 : sorted.length + 1;
  },

  async getTopCommands() {
    const stats = await database.get('stats:commands') || {};
    return Object.entries(stats)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  },

  async getTotalAIResponses() {
    const stats = await database.get('stats:ai_responses') || 0;
    return stats;
  },

  async incrementCommandUsage(commandName) {
    const stats = await database.get('stats:commands') || {};
    stats[commandName] = (stats[commandName] || 0) + 1;
    await database.set('stats:commands', stats);
  }
};