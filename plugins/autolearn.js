/**
 * TESLA RADIX - Auto Learning Control Center
 * Manages the Poly-Model Swarm & Meta-Cognitive System
 */

import AutoLearning from '../src/core/AutoLearning.js';
import database from '../src/lib/database.js';
import config from '../config.js';

export default {
  name: 'autolearn',
  type: 'command',
  description: 'Control & Debug Auto Learning System',
  category: 'developer',
  aliases: ['al', 'learning'],
  usage: 'autolearn <stats|teach|test|toggle>',
  minArgs: 1,
  ownerOnly: true, // Hanya Developer yang boleh akses
  cooldown: 2000,

  async execute(msg, sock) {
    const action = msg.args[0].toLowerCase();

    switch (action) {
      case 'stats':
        await this.showStats(msg);
        break;
        
      case 'teach':
        await this.manualTeach(msg);
        break;
        
      case 'test':
        await this.testSwarm(msg);
        break;
        
      case 'toggle':
        await this.toggleSystem(msg);
        break;
        
      default:
        await msg.reply(`❌ *Auto Learning Command*\n\n` +
          `🔹 *${config.bot.prefix}autolearn stats*\n` +
          `   View memory & provider stats\n\n` +
          `🔹 *${config.bot.prefix}autolearn teach <query> | <correction>*\n` +
          `   Manually inject wisdom\n\n` +
          `🔹 *${config.bot.prefix}autolearn test <query> | <bad_response>*\n` +
          `   Test Swarm Critic (Debug)\n\n` +
          `🔹 *${config.bot.prefix}autolearn toggle*\n` +
          `   Enable/Disable system`);
    }
  },

  /**
   * Show System Statistics
   */
  async showStats(msg) {
    try {
      const lessons = await database.getByPrefix('learning:lesson:');
      const activeProviders = config.autoLearning.priorityOrder.join(' ➔ ');
      
      let text = `🧠 *META-COGNITIVE STATUS*\n\n`;
      text += `🟢 *Status:* ${config.autoLearning.enabled ? 'ACTIVE' : 'HIBERNATING'}\n`;
      text += `📚 *Long-Term Memory:* ${lessons.length} lessons learned\n`;
      text += `🤖 *Swarm Network:* ${activeProviders}\n`;
      text += `💾 *Dataset Builder:* ${config.autoLearning.saveDataset ? 'ON' : 'OFF'}\n\n`;
      
      text += `*Recent Lessons:*\n`;
      const recent = lessons.slice(-3).reverse();
      
      if (recent.length > 0) {
        recent.forEach(l => {
          text += `▪️ "${l.value.trigger}" → ${l.value.correction.substring(0, 30)}...\n`;
        });
      } else {
        text += `(No lessons learned yet)`;
      }

      await msg.reply(text);
    } catch (error) {
      await msg.reply(`❌ Error fetching stats: ${error.message}`);
    }
  },

  /**
   * Manual Teaching Override
   * Usage: .autolearn teach siapa presiden indonesia? | Presiden saat ini adalah Prabowo Subianto.
   */
  async manualTeach(msg) {
    const content = msg.args.slice(1).join(' ');
    const parts = content.split('|');

    if (parts.length < 2) {
      return await msg.reply(`❌ Format salah.\nUsage: ${config.bot.prefix}autolearn teach <query> | <correction>`);
    }

    const query = parts[0].trim();
    const correction = parts[1].trim();

    try {
      await AutoLearning.saveLesson(query, correction, "Manual Owner Override");
      await msg.react('✅');
      await msg.reply(`🧠 *Lesson Injected*\n\nTrigger: "${query}"\nCorrection: "${correction}"\n\nAION will now remember this.`);
    } catch (error) {
      await msg.reply(`❌ Failed to save lesson: ${error.message}`);
    }
  },

  /**
   * Test Swarm Capability (Debug Mode)
   * Memaksa sistem melakukan kritik untuk melihat provider mana yang merespon.
   */
  async testSwarm(msg) {
    const content = msg.args.slice(1).join(' ');
    let query = "1 + 1 equals?";
    let badResponse = "The answer is 5.";

    if (content.includes('|')) {
      const parts = content.split('|');
      query = parts[0].trim();
      badResponse = parts[1].trim();
    }

    await msg.reply(`🔄 *Testing Swarm Network...*\n\nQuery: "${query}"\nBad Response: "${badResponse}"\n\n_Waiting for critique..._`);

    try {
      const startTime = Date.now();
      const result = await AutoLearning.executeCritiqueSwarm(query, badResponse);
      const duration = Date.now() - startTime;

      if (!result) {
        return await msg.reply('❌ All Providers Failed. Check console/logs.');
      }

      const { provider, data } = result;

      let report = `✅ *Swarm Test Success*\n\n`;
      report += `🤖 *Responder:* ${provider.toUpperCase()}\n`;
      report += `⏱️ *Latency:* ${duration}ms\n`;
      report += `📊 *Score:* ${data.score}/100\n\n`;
      report += `💡 *Critique:* ${data.reasoning}\n`;
      report += `📝 *Better Response:* "${data.betterResponse}"`;

      await msg.reply(report);

    } catch (error) {
      console.error(error);
      await msg.reply(`❌ Critical Error: ${error.message}`);
    }
  },

  /**
   * Toggle System On/Off
   */
  async toggleSystem(msg) {
    config.autoLearning.enabled = !config.autoLearning.enabled;
    const status = config.autoLearning.enabled ? 'ENABLED 🟢' : 'DISABLED 🔴';
    await msg.reply(`🧠 Auto Learning System is now *${status}*`);
  }
};