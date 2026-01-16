import config from '../config.js';

// ============================================
// PLUGIN: HELP (DETAILED COMMAND INFO)
// ============================================
export default {
  name: 'help',
  type: 'command',
  description: 'Get detailed help for a specific command',
  category: 'general',
  usage: 'help <command>',
  minArgs: 1,
  cooldown: 3000,
  hidden: true, // Hidden from menu, shown via .help
  
  async execute(msg, sock, pluginManager) {
    const commandName = msg.args[0].toLowerCase();
    const command = pluginManager.getCommand(commandName);

    if (!command) {
      return await msg.reply(`❌ Command '${commandName}' not found.\n\nUse ${config.bot.prefix}menu to see all commands.`);
    }

    let helpText = `📖 *COMMAND HELP*\n\n`;
    helpText += `🔹 *Name:* ${commandName}\n`;
    helpText += `📝 *Description:* ${command.description || 'No description'}\n`;
    helpText += `📂 *Category:* ${command.category || 'general'}\n`;
    helpText += `💬 *Usage:* ${config.bot.prefix}${command.usage || commandName}\n`;
    
    if (command.aliases && command.aliases.length > 0) {
      helpText += `🔄 *Aliases:* ${command.aliases.join(', ')}\n`;
    }
    
    if (command.minArgs > 0) {
      helpText += `📊 *Min Arguments:* ${command.minArgs}\n`;
    }
    
    if (command.cooldown) {
      helpText += `⏱️  *Cooldown:* ${command.cooldown / 1000}s\n`;
    }
    
    helpText += `\n🔒 *Permissions:*\n`;
    helpText += `├─ Owner Only: ${command.ownerOnly ? '✅' : '❌'}\n`;
    helpText += `├─ Group Only: ${command.groupOnly ? '✅' : '❌'}\n`;
    helpText += `└─ Private Only: ${command.privateOnly ? '✅' : '❌'}\n`;

    if (command.maintenance) {
      helpText += `\n⚠️ *This command is currently under maintenance.*\n`;
    }

    await msg.reply(helpText);
  }
};
