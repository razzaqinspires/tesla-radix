/**
 * TESLA RADIX - Cognitive Plugin System
 * Dynamic Loader, Hot-Reload Engine & Command Executor
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import config from '../../config.js';
import database from '../lib/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class PluginManager {
  constructor() {
    this.commands = new Map();      // Map<commandName, commandObject>
    this.aliases = new Map();       // Map<alias, commandName>
    this.cooldowns = new Map();     // Map<userId_command, timestamp>
    this.pluginDir = config.plugins.directory;
    this.watchers = new Map();      // File watchers
    this.isReloading = false;
  }

  /**
   * Initialize & Load All Plugins
   */
  async loadPlugins() {
    console.log('[PLUGIN_MANAGER] 🧠 Loading Cognitive Modules...');
    
    // Pastikan direktori ada
    if (!fs.existsSync(this.pluginDir)) {
      fs.mkdirSync(this.pluginDir, { recursive: true });
    }

    // Baca semua file .js
    const files = fs.readdirSync(this.pluginDir).filter(file => file.endsWith('.js'));
    
    // Load secara paralel untuk kecepatan
    const loadPromises = files.map(file => this.loadPlugin(file));
    await Promise.all(loadPromises);

    console.log(`[PLUGIN_MANAGER] ✓ Loaded ${this.commands.size} commands successfully.`);

    // Aktifkan Hot Reload jika diizinkan
    if (config.plugins.hotReload) {
      this.watchPlugins();
    }
  }

  /**
   * Load Single Plugin (Dynamically)
   */
  async loadPlugin(filename, isReload = false) {
    try {
      const filePath = path.join(this.pluginDir, filename);
      
      // CACHE BUSTING: Tambahkan query param agar import ulang memaksa reload
      const importPath = `${pathToFileURL(filePath).href}?update=${Date.now()}`;
      
      const module = await import(importPath);
      const plugin = module.default;

      // Validasi Struktur Plugin
      if (!plugin || !plugin.name || typeof plugin.execute !== 'function') {
        console.warn(`[PLUGIN_MANAGER] ⚠️ Skipped invalid plugin: ${filename}`);
        return;
      }

      // Bersihkan data lama jika reload
      if (isReload) {
        this.unloadPlugin(plugin.name);
      }

      // Registrasi Command
      this.commands.set(plugin.name, plugin);

      // Registrasi Alias
      if (plugin.aliases && Array.isArray(plugin.aliases)) {
        plugin.aliases.forEach(alias => {
          this.aliases.set(alias, plugin.name);
        });
      }

      if (isReload) {
        console.log(`[PLUGIN_MANAGER] 🔄 Hot-Reloaded: ${plugin.name}`);
      }
      
      return plugin;

    } catch (error) {
      console.error(`[PLUGIN_MANAGER] ❌ Failed to load ${filename}:`, error);
    }
  }

  /**
   * Unload Plugin (Cleanup Memory)
   */
  unloadPlugin(commandName) {
    const cmd = this.commands.get(commandName);
    if (!cmd) return;

    // Hapus command
    this.commands.delete(commandName);

    // Hapus aliases
    if (cmd.aliases) {
      cmd.aliases.forEach(alias => this.aliases.delete(alias));
    }
    
    // Note: JS Garbage Collector akan membersihkan sisanya secara otomatis
    // selama tidak ada referensi global yang tertinggal.
  }

  /**
   * Watch Directory for Changes (Hot Reload)
   */
  watchPlugins() {
    if (this.watchers.size > 0) return; // Sudah watching

    console.log('[PLUGIN_MANAGER] 👀 Hot-Reload Watcher Active');
    
    fs.watch(this.pluginDir, (eventType, filename) => {
      if (!filename || !filename.endsWith('.js')) return;
      if (this.isReloading) return; // Debounce sederhana

      this.isReloading = true;
      setTimeout(async () => {
        // Cek apakah file masih ada (bukan dihapus)
        if (fs.existsSync(path.join(this.pluginDir, filename))) {
            await this.loadPlugin(filename, true);
        } else {
            console.log(`[PLUGIN_MANAGER] 🗑️ Plugin deleted: ${filename}`);
            // Logika unload file yang dihapus agak kompleks karena kita butuh tau nama commandnya
            // Untuk saat ini kita biarkan di memori sampai restart
        }
        this.isReloading = false;
      }, 500); // Tunggu 500ms untuk memastikan write selesai
    });
  }

  /**
   * Execute Command Logic
   */
  async executeCommand(msg, sock) {
    // 1. Parsing Command
    const commandName = msg.command.toLowerCase();
    let cmd = this.commands.get(commandName);

    // Cek Alias jika command utama tidak ketemu
    if (!cmd) {
      const aliasName = this.aliases.get(commandName);
      if (aliasName) cmd = this.commands.get(aliasName);
    }

    if (!cmd) return false; // Command tidak ditemukan

    try {
      // 2. Permission Checks
      
      // Owner Only
      if (cmd.ownerOnly && !msg.isOwner) {
        await msg.reply('⚠️ Access Denied: Creator authorization required.');
        return true;
      }

      // Admin Only (Group)
      if (cmd.adminOnly && msg.isGroup && !msg.isAdmin) {
        await msg.reply('⚠️ Access Denied: Group Administrator privileges required.');
        return true;
      }

      // Group Only
      if (cmd.groupOnly && !msg.isGroup) {
        await msg.reply('⚠️ Protocol Mismatch: This command is restricted to Group Networks.');
        return true;
      }

      // Private Only
      if (cmd.privateOnly && msg.isGroup) {
        await msg.reply('⚠️ Protocol Mismatch: Secure line required (Private Chat only).');
        return true;
      }

      // 3. Cooldown Check
      if (!msg.isOwner && cmd.cooldown) {
        const key = `${msg.senderJid}_${cmd.name}`;
        const now = Date.now();
        const lastUsage = this.cooldowns.get(key);

        if (lastUsage && (now - lastUsage) < cmd.cooldown) {
          const timeLeft = ((cmd.cooldown - (now - lastUsage)) / 1000).toFixed(1);
          await msg.reply(`⏳ Cooling down... Wait ${timeLeft}s.`);
          return true;
        }
        
        this.cooldowns.set(key, now);
      }

      // 4. Argument Validation
      if (cmd.minArgs && msg.args.length < cmd.minArgs) {
        let usage = `⚠️ Missing Arguments.\n\nUsage: *${config.bot.prefix}${cmd.name} ${cmd.usage || ''}*`;
        if (cmd.description) usage += `\nDesc: ${cmd.description}`;
        await msg.reply(usage);
        return true;
      }

      // 5. EXECUTION
      // Kirim instance 'this' (PluginManager) sebagai argumen ke-3 agar plugin bisa akses command lain
      await cmd.execute(msg, sock, this);
      
      // 6. Log Stats
      this.logUsage(cmd.name);

      return true;

    } catch (error) {
      console.error(`[PLUGIN_MANAGER] Execution Error (${cmd.name}):`, error);
      await msg.reply(`❌ *System Error*\n\nCommand: ${cmd.name}\nTrace: ${error.message}`);
      return true;
    }
  }

  /**
   * Helper: Log Command Usage to DB
   */
  async logUsage(commandName) {
    if (!config.stats.enabled) return;
    try {
      const stats = await database.get('stats:commands') || {};
      stats[commandName] = (stats[commandName] || 0) + 1;
      await database.set('stats:commands', stats);
    } catch (e) {
      // Silent fail for stats
    }
  }

  /**
   * Helper: Get All Commands (untuk Menu)
   */
  getCommandList() {
    return Array.from(this.commands.values());
  }
}

// Singleton Export
export default new PluginManager();