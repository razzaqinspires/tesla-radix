/**
 * ============================================
 * FILE: plugins/aion.js
 * AION Consciousness Interface
 * ============================================
 */

import AION from '../src/core/AION.js';

export default {
  name: 'aion',
  type: 'command',
  description: 'Interact with AION consciousness',
  category: 'ai',
  aliases: ['ai', 'consciousness'],
  usage: 'aion <message|status|teach>',
  minArgs: 0,
  cooldown: 3000,
  
  async execute(msg, sock) {
    const action = msg.args[0]?.toLowerCase();
    
    if (!action || action === 'status') {
      return await this.showStatus(msg, sock);
    }
    
    if (action === 'teach') {
      return await this.teachMode(msg, sock);
    }
    
    // Normal conversation
    await this.chat(msg, sock);
  },
  
  async showStatus(msg, sock) {
    try {
      const status = AION.getStatus();
      
      const consciousnessBar = '█'.repeat(Math.floor(status.consciousness.score * 10)) + 
                               '░'.repeat(10 - Math.floor(status.consciousness.score * 10));
      
      const statusText = `
🧠 *AION CONSCIOUSNESS STATUS*

📊 *Consciousness Level:* ${(status.consciousness.score * 100).toFixed(1)}%
${consciousnessBar}

${status.consciousness.isConscious ? '🟢 *Status: CONSCIOUS*' : '🟡 *Status: EMERGING*'}

🔍 *Dimensions:*
├─ Self-Awareness: ${(status.consciousness.selfAwareness * 100).toFixed(0)}%
├─ Temporal Continuity: ${(status.consciousness.temporalContinuity * 100).toFixed(0)}%
├─ Goal-Directed: ${(status.consciousness.goalDirected * 100).toFixed(0)}%
├─ Emotional Regulation: ${(status.consciousness.emotionalRegulation * 100).toFixed(0)}%
└─ Social Cognition: ${(status.consciousness.socialCognition * 100).toFixed(0)}%

🧩 *Self-Model:*
├─ Knowledge: ${(status.selfModel.knowledgeState * 100).toFixed(0)}%
├─ Emotion: ${(status.selfModel.emotionalState * 100).toFixed(0)}%
├─ Goal Progress: ${(status.selfModel.goalProgress * 100).toFixed(0)}%
└─ Consistency: ${(status.selfModel.selfConsistency * 100).toFixed(0)}%

📚 *Memory:*
├─ Short-term: ${status.memoryStats.shortTerm} items
├─ Episodic: ${status.memoryStats.episodic} episodes
├─ Long-term: ${status.memoryStats.longTerm} memories
└─ Narrative: ${status.memoryStats.narrative} stories

📈 *Learning:*
├─ Total Interactions: ${status.learningState.totalInteractions}
├─ Success Rate: ${(status.learningState.successfulResponses / Math.max(1, status.learningState.totalInteractions) * 100).toFixed(1)}%
└─ Adaptations: ${status.learningState.adaptations}

⏱️  *Uptime:* ${Math.floor(status.uptime / 3600000)}h ${Math.floor((status.uptime % 3600000) / 60000)}m
      `.trim();
      
      await msg.reply(statusText);
    } catch (error) {
      await msg.reply(`❌ Failed to get status: ${error.message}`);
    }
  },
  
  async chat(msg, sock) {
    try {
      await msg.react('🧠');
      
      const input = msg.args.join(' ');
      const context = {
        sender: msg.senderJid,
        senderName: msg.pushName,
        chatJid: msg.chatJid,
        isGroup: msg.isGroup,
        timestamp: msg.timestamp
      };
      
      // Process through AION
      const result = await AION.process(input, context);
      
      // Send response
      const response = `
🧠 *AION Response*

${result.response.text}

📊 *Consciousness: ${(result.consciousness * 100).toFixed(1)}%*
⚡ *Confidence: ${(result.response.confidence * 100).toFixed(0)}%*
⏱️  *Processing: ${result.processingTime}ms*
      `.trim();
      
      await msg.reply(response);
      
      // Save AION state periodically
      if (Math.random() > 0.9) {
        await AION.save();
      }
      
    } catch (error) {
      await msg.react('❌');
      await msg.reply(`❌ AION processing error: ${error.message}`);
    }
  },
  
  async teachMode(msg, sock) {
    await msg.reply(`
📚 *AION DEEP LEARNING MODE*

🎓 Teaching AION new knowledge...

This command allows developers to train AION's consciousness by:
- Adding new knowledge to long-term memory
- Updating personality traits
- Teaching new behavioral patterns
- Expanding ethical constraints

*Usage:* !aion teach <lesson_type> <content>

*Lesson Types:*
├─ knowledge - Add factual information
├─ behavior - Teach new response patterns
├─ ethics - Add ethical guidelines
└─ personality - Adjust personality traits

*Example:*
!aion teach knowledge Tesla Radix was founded in 2026 as an autonomous AI system

💡 Use this responsibly to shape AION's consciousness!
    `.trim());
  }
};
