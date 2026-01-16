/**
 * EXAMPLE PLUGIN - Ping Command
 * Type: Command Plugin
 * Usage: .ping
 */

export default {
  name: 'Ping',
  type: 'command',
  command: 'ping',
  aliases: ['p', 'speed'],
  category: 'utility',
  description: 'Check bot response time',
  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,
  cooldown: 3000, // 3 seconds

  async execute(context) {
    const { reply, raw } = context;

    const timestamp = raw.messageTimestamp * 1000;
    const latency = Date.now() - timestamp;

    await reply(`🏓 *Pong!*\n\n⏱️ Response Time: ${latency}ms`);
  }
};