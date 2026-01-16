/**
 * TESLA RADIX - Instagram Login/Logout Command
 * Developer-only Instagram access control
 */

import workerBridge from '../src/core/worker_bridge.js';
import database from '../src/lib/database.js';
import config from '../config.js';

export default {
  name: 'ig',
  type: 'command',
  description: 'Instagram login/logout (Developer only)',
  category: 'developer',
  aliases: ['instagram', 'insta'],
  usage: 'ig <login|logout|status> [username] [password]',
  minArgs: 1,
  ownerOnly: true, // Developer only
  cooldown: 5000,
  
  async execute(msg, sock) {
    const action = msg.args[0].toLowerCase();
    
    switch (action) {
      case 'login':
        await this.handleLogin(msg, sock);
        break;
        
      case 'logout':
        await this.handleLogout(msg, sock);
        break;
        
      case 'status':
        await this.handleStatus(msg, sock);
        break;
        
      default:
        await msg.reply(`❌ Unknown action: ${action}\n\nUsage: !ig <login|logout|status>`);
    }
  },
  
  async handleLogin(msg, sock) {
    const username = msg.args[1];
    const password = msg.args[2];
    
    if (!username || !password) {
      return await msg.reply('❌ Usage: !ig login <username> <password>');
    }
    
    await msg.react('🔐');
    await msg.reply('🔄 Logging in to Instagram...');
    
    try {
      // Login via worker
      const result = await workerBridge.instagramLogin(username, password);
      
      if (result.success) {
        // Store session
        await database.set('instagram:session', {
          username: result.username,
          userId: result.userId,
          loggedIn: true,
          loginTime: Date.now()
        }, true);
        
        // Update config
        config.instagram.enabled = true;
        
        await msg.react('✅');
        await msg.reply(`✅ *Instagram Login Successful!*\n\n👤 Username: ${result.username}\n🆔 User ID: ${result.userId}\n\n🤖 Autonomous posting is now ENABLED.`);
        
        // Post notification to newsletter
        await this.postToNewsletter(sock, {
          type: 'system',
          message: `🟢 Instagram Integration Activated\n\nDeveloper has enabled Instagram autonomous posting.`
        });
      } else {
        throw new Error('Login failed');
      }
    } catch (error) {
      await msg.react('❌');
      await msg.reply(`❌ Instagram login failed:\n\n${error.message}\n\n💡 Check your credentials and try again.`);
    }
  },
  
  async handleLogout(msg, sock) {
    await msg.react('🔓');
    
    try {
      const session = await database.get('instagram:session');
      
      if (!session || !session.loggedIn) {
        return await msg.reply('⚠️ Not logged in to Instagram.');
      }
      
      // Clear session
      await database.delete('instagram:session');
      
      // Update config
      config.instagram.enabled = false;
      
      await msg.react('✅');
      await msg.reply(`✅ *Instagram Logout Successful!*\n\n👤 Account: ${session.username}\n\n🤖 Autonomous posting is now DISABLED.`);
      
      // Post notification to newsletter
      await this.postToNewsletter(sock, {
        type: 'system',
        message: `🔴 Instagram Integration Deactivated\n\nDeveloper has disabled Instagram autonomous posting.`
      });
    } catch (error) {
      await msg.react('❌');
      await msg.reply(`❌ Logout failed: ${error.message}`);
    }
  },
  
  async handleStatus(msg, sock) {
    try {
      const session = await database.get('instagram:session');
      
      if (!session || !session.loggedIn) {
        return await msg.reply('🔴 *Instagram Status: OFFLINE*\n\n❌ Not logged in.\n\nUse: !ig login <username> <password>');
      }
      
      const uptime = Date.now() - session.loginTime;
      const hours = Math.floor(uptime / 3600000);
      const minutes = Math.floor((uptime % 3600000) / 60000);
      
      const status = `
🟢 *Instagram Status: ONLINE*

👤 *Account:*
├─ Username: ${session.username}
├─ User ID: ${session.userId}
└─ Session: ${hours}h ${minutes}m

🤖 *Autonomous Features:*
├─ Auto-post Registration: ${config.instagram.autoPostRegistration ? '✅' : '❌'}
├─ Auto-post Profile Update: ${config.instagram.autoPostProfileUpdate ? '✅' : '❌'}
└─ Newsletter Integration: ${config.instagram.postToNewsletter ? '✅' : '❌'}

📊 *Statistics:*
├─ Total Posts: ${await this.getPostCount()}
└─ Last Post: ${await this.getLastPostTime()}
      `.trim();
      
      await msg.reply(status);
    } catch (error) {
      await msg.reply(`❌ Error getting status: ${error.message}`);
    }
  },
  
  async postToNewsletter(sock, data) {
    if (!config.bot.newsletter.enabled || !config.bot.newsletter.autoPost) {
      return;
    }
    
    try {
      await sock.sendMessage(config.bot.newsletter.jid, {
        text: `📢 *TESLA RADIX SYSTEM UPDATE*\n\n${data.message}\n\n⏰ ${new Date().toLocaleString()}`
      });
    } catch (error) {
      console.error('Failed to post to newsletter:', error);
    }
  },
  
  async getPostCount() {
    const posts = await database.getByPrefix('instagram:post:');
    return posts.length;
  },
  
  async getLastPostTime() {
    const posts = await database.getByPrefix('instagram:post:');
    if (posts.length === 0) return 'Never';
    
    const latest = posts[posts.length - 1].value;
    return new Date(latest.timestamp).toLocaleString();
  }
};