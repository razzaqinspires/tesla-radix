/**
 * TESLA RADIX - Registration System
 * FIXED: Usage string duplication
 */

import workerBridge from '../src/core/worker_bridge.js';
import database from '../src/lib/database.js';
import config from '../config.js';

export default {
  name: 'register',
  type: 'command',
  description: 'Register to Tesla Radix business',
  category: 'business',
  aliases: ['signup', 'join'],
  
  // FIXED: Hapus 'register' di sini karena PluginManager sudah menambahkannya otomatis
  usage: '<name> <email> [phone]',
  
  minArgs: 2,
  cooldown: 60000,
  
  async execute(msg, sock) {
    const name = msg.args[0];
    const email = msg.args[1];
    const phone = msg.args[2] || msg.senderJid.split('@')[0];
    
    await msg.react('📝');
    await msg.reply('🔄 Processing your registration...');
    
    try {
      // 1. Cek duplikasi registrasi
      const existing = await database.get(`${config.registration?.storagePrefix || 'registration:'}${msg.senderJid}`);
      
      if (existing) {
        return await msg.reply('⚠️ You are already registered!\n\nUse !profile to view your information.');
      }
      
      // 2. Siapkan data registrasi
      const registration = {
        jid: msg.senderJid,
        name,
        email,
        phone,
        registeredAt: Date.now(),
        registeredBy: msg.pushName,
        status: 'active',
        id: this.generateRegistrationId()
      };
      
      // 3. Simpan ke database
      await database.set(`${config.registration?.storagePrefix || 'registration:'}${msg.senderJid}`, registration);
      
      // 4. Generate Welcome Card
      await msg.reply('🎨 Generating your welcome card...');
      
      const profileBuffer = await this.getProfileImageBuffer(sock, msg.senderJid);
      
      const welcomeCard = await workerBridge.execute('visual', 'registration_card', {
        name,
        email,
        phone,
        registrationId: registration.id,
        registeredAt: new Date(registration.registeredAt).toLocaleDateString(),
        profileImage: profileBuffer,
        template: { width: 1080, height: 1350 }
      });

      if (!welcomeCard) throw new Error("Failed to generate card");
      const cardBuffer = Buffer.from(welcomeCard);

      // 5. Kirim Kartu
      await sock.sendMessage(msg.chatJid, {
        image: cardBuffer,
        caption: `🎉 *REGISTRATION SUCCESSFUL!*\n\nWelcome to Tesla Radix, *${name}*!\n\n🆔 ID: ${registration.id}\n📧 Email: ${email}\n📱 Phone: ${phone}\n\nType *!menu* to start exploring.`
      });

      // 6. Post ke Instagram (Jika fitur aktif)
      if (config.instagram?.autoPostRegistration) {
        this.postToInstagram(sock, cardBuffer, registration);
      }
      
    } catch (error) {
      console.error('Registration error:', error);
      await msg.reply(`❌ Registration failed:\n\n${error.message}\n\nPlease try again later.`);
    }
  },
  
  async getProfileImageBuffer(sock, jid) {
    try {
      const url = await sock.profilePictureUrl(jid, 'image');
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (e) {
      return null;
    }
  },

  async postToInstagram(sock, imageBuffer, registration) {
    try {
      const caption = `🎉 WELCOME NEW MEMBER!\n\nPlease welcome ${registration.name} to the Tesla Radix family!\n\n#TeslaRadix #NewMember #Community #AI`;
      
      // Gunakan helper instagramPost dari workerBridge
      const result = await workerBridge.instagramPost(imageBuffer, caption);
      
      if (result.success) {
         if (config.bot.newsletter?.enabled) {
           await sock.sendMessage(config.bot.newsletter.jid, {
             text: `📢 *NEW MEMBER JOINED!*\n\n🎉 Welcome ${registration.name}!\n\n📸 *Instagram Post:*\n${result.url}\n\n🆔 Registration ID: ${registration.id}\n⏰ ${new Date().toLocaleString()}`
           });
        }
        console.log(`✅ Posted registration to Instagram: ${result.url}`);
      }
    } catch (error) {
      console.error('Failed to post to Instagram:', error.message);
    }
  },
  
  generateRegistrationId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 5).toUpperCase();
    return `TR-${timestamp}-${random}`;
  }
};