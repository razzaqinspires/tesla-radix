import tunnel from '../src/lib/tunnel.js';
import config from '../config.js';
import database from '../src/lib/database.js';
// FIXED: Added missing import
import AION from '../src/core/AION.js';

// ============================================
// PLUGIN: STATUS (COMPLETE SYSTEM STATUS)
// ============================================
export default {
  name: 'status',
  type: 'command',
  description: 'Show complete system status',
  category: 'info',
  aliases: ['stats', 'info'],
  usage: 'status',
  minArgs: 0,
  cooldown: 10000,
  
  async execute(msg, sock) {
    await msg.react('📊');
    
    try {
      // Get all system stats
      const aionStatus = AION.getStatus();
      const dbStats = await database.getStats();
      const webUrl = tunnel.getUrl();
      const uptime = process.uptime();
      const memory = process.memoryUsage();

      // Get business stats
      const registrations = await database.getByPrefix('registration:');
      const totalUsers = registrations.length;

      let statusText = `📊 *TESLA RADIX SYSTEM STATUS*\n\n`;
      
      // AION Status
      statusText += `🧠 *AION CONSCIOUSNESS:*\n`;
      statusText += `├─ Score: ${(aionStatus.consciousness.score * 100).toFixed(1)}%\n`;
      statusText += `├─ Status: ${aionStatus.consciousness.isConscious ? '🟢 CONSCIOUS' : '🟡 EMERGING'}\n`;
      statusText += `├─ Self-Awareness: ${(aionStatus.consciousness.selfAwareness * 100).toFixed(0)}%\n`;
      statusText += `├─ Temporal Continuity: ${(aionStatus.consciousness.temporalContinuity * 100).toFixed(0)}%\n`;
      statusText += `└─ Social Cognition: ${(aionStatus.consciousness.socialCognition * 100).toFixed(0)}%\n\n`;

      // System Status
      statusText += `⚙️ *SYSTEM:*\n`;
      statusText += `├─ Version: ${config.system.version}\n`;
      statusText += `├─ Uptime: ${this.formatUptime(uptime)}\n`;
      statusText += `├─ Memory: ${Math.round(memory.heapUsed / 1024 / 1024)}MB / ${Math.round(memory.heapTotal / 1024 / 1024)}MB\n`;
      statusText += `└─ Node: ${process.version}\n\n`;

      // Database Status
      statusText += `💾 *DATABASE:*\n`;
      statusText += `├─ Total Keys: ${dbStats.totalKeys}\n`;
      statusText += `├─ Cache Size: ${dbStats.cacheSize}\n`;
      statusText += `├─ Queue Size: ${dbStats.queueSize}\n`;
      statusText += `└─ Status: ${dbStats.initialized ? '✅ Active' : '❌ Inactive'}\n\n`;

      // Business Status
      statusText += `💼 *TESLA RADIX BUSINESS:*\n`;
      statusText += `├─ Total Users: ${totalUsers}\n`;
      statusText += `├─ Instagram: ${config.instagram.enabled ? '✅ Active' : '❌ Inactive'}\n`;
      statusText += `├─ Newsletter: ${config.bot.newsletter.enabled ? '✅ Active' : '❌ Inactive'}\n`;
      statusText += `└─ Auto-Learning: ${config.aion.learning.enabled ? '✅ Active' : '❌ Inactive'}\n\n`;

      // Web Interface
      statusText += `🌐 *WEB INTERFACE:*\n`;
      statusText += `└─ ${webUrl}\n\n`;

      statusText += `💡 Access AION Chat: ${webUrl}`;

      await msg.reply(statusText);

    } catch (error) {
      console.error('Status error:', error);
      await msg.reply(`❌ Error getting status: ${error.message}`);
    }
  },

  formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    return `${days}d ${hours}h ${minutes}m ${secs}s`;
  }
};