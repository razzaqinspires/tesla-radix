/**
 * TESLA RADIX - Persistence Layer (LevelDB Wrapper)
 * ACID-Compliant, High-Performance, Anti-Corruption Storage
 */

import { Level } from 'level';
import { mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import config from '../../config.js';

class TeslaRadixPersistenceLayer {
  constructor() {
    this.db = null;
    this.queue = [];
    this.isProcessing = false;
    this.initialized = false;
    this.path = config.database.path || './database';
    
    // Cache sederhana untuk akses super-cepat (L1 Cache)
    this.memoryCache = new Map();
  }

  /**
   * Initialize Database Connection
   */
  async initialize() {
    if (this.initialized) return this;

    console.log('[DATABASE] Initializing Persistence Layer...');
    
    try {
      // Ensure directory exists
      if (!existsSync(this.path)) {
        await mkdir(this.path, { recursive: true });
      }

      // Initialize LevelDB
      this.db = new Level(this.path, {
        valueEncoding: 'json',
        compression: true,
        cacheSize: config.database.cacheSize || 64 * 1024 * 1024
      });

      await this.db.open();
      this.initialized = true;
      console.log(`[DATABASE] ✓ Securely anchored at: ${this.path}`);
      
      return this;
    } catch (error) {
      console.error('[DATABASE] ☠️ CRITICAL FAILURE:', error);
      throw error;
    }
  }

  /**
   * WRITE OPERATION (Queue-based for concurrency safety)
   */
  async set(key, value) {
    if (!this.initialized) await this.initialize();

    // Update L1 Cache immediately for responsiveness
    this.memoryCache.set(key, value);

    return new Promise((resolve, reject) => {
      this.queue.push({ type: 'put', key, value, resolve, reject });
      this._processQueue();
    });
  }

  /**
   * READ OPERATION
   */
  async get(key) {
    if (!this.initialized) await this.initialize();

    // Check L1 Cache first
    if (this.memoryCache.has(key)) {
      return this.memoryCache.get(key);
    }

    try {
      const value = await this.db.get(key);
      this.memoryCache.set(key, value); // Populate cache
      return value;
    } catch (error) {
      if (error.code === 'LEVEL_NOT_FOUND') return null;
      throw error;
    }
  }

  /**
   * DELETE OPERATION
   */
  async delete(key) {
    if (!this.initialized) await this.initialize();
    
    this.memoryCache.delete(key);

    return new Promise((resolve, reject) => {
      this.queue.push({ type: 'del', key, resolve, reject });
      this._processQueue();
    });
  }

  /**
   * INTERNAL: Process Write Queue (Batching)
   */
  async _processQueue() {
    if (this.isProcessing || this.queue.length === 0) return;

    this.isProcessing = true;
    const batchOps = [];
    const callbacks = [];

    // Ambil semua item di antrian untuk batch write (max 100 per tick)
    while (this.queue.length > 0 && batchOps.length < 100) {
      const task = this.queue.shift();
      if (task.type === 'put') {
        batchOps.push({ type: 'put', key: task.key, value: task.value });
      } else if (task.type === 'del') {
        batchOps.push({ type: 'del', key: task.key });
      }
      callbacks.push(task);
    }

    try {
      if (batchOps.length > 0) {
        await this.db.batch(batchOps);
      }
      
      // Notify all waiters
      callbacks.forEach(cb => cb.resolve(true));
    } catch (error) {
      console.error('[DATABASE] Batch Write Error:', error);
      callbacks.forEach(cb => cb.reject(error));
    } finally {
      this.isProcessing = false;
      // Jika masih ada sisa, proses lagi
      if (this.queue.length > 0) setTimeout(() => this._processQueue(), 5);
    }
  }

  /**
   * ADVANCED QUERY: Get By Prefix (Scanning)
   * Crucial for 'autolearn stats', 'profile leaderboard', etc.
   */
  async getByPrefix(prefix) {
    if (!this.initialized) await this.initialize();

    const results = [];
    // LevelDB iterator range query
    const iterator = this.db.iterator({
      gte: prefix,
      lte: prefix + '\xFF'
    });

    for await (const [key, value] of iterator) {
      results.push({ key, value });
    }

    return results;
  }

  /**
   * STATISTICS (Used by Status Monitor)
   */
  async getStats() {
    if (!this.initialized) return { initialized: false };

    // Karena LevelDB abstract tidak punya .stats() langsung yang standar,
    // kita hitung manual atau gunakan properti internal jika ada.
    // Untuk performa, kita hanya hitung keys jika diminta, atau return L1 Cache size.
    
    // Perkiraan kasar statistik
    let keyCount = 0;
    // Note: Iterating seluruh DB lambat, kita lakukan sampling atau tracking
    // Untuk keperluan 'status monitor', kita hanya return basic info
    
    return {
      initialized: true,
      cacheSize: this.memoryCache.size,
      queueSize: this.queue.length,
      path: this.path,
      backend: 'leveldown'
    };
  }

  /**
   * Retrieve total keys count (Expensive Operation)
   * Only call when necessary
   */
  async countKeys() {
    if (!this.initialized) return 0;
    let count = 0;
    const keys = this.db.keys();
    for await (const key of keys) count++;
    return count;
  }

  /**
   * CLEANUP: Graceful Shutdown
   */
  async close() {
    if (!this.db) return;
    
    console.log('[DATABASE] Flushing write queue...');
    // Tunggu antrian kosong
    while (this.queue.length > 0 || this.isProcessing) {
      await new Promise(r => setTimeout(r, 100));
    }

    await this.db.close();
    this.initialized = false;
    console.log('[DATABASE] ✓ Connection closed safely');
  }

  // --- ALIASES FOR COMPATIBILITY ---
  
  async stats() {
    // Legacy alias for plugins that call db.stats()
    const baseStats = await this.getStats();
    // Inject totalKeys for compatibility with status_monitor.js
    // Warning: This is slow on huge DBs
    baseStats.totalKeys = await this.countKeys(); 
    return baseStats;
  }

  async terminateConnection() {
    return this.close();
  }
}

// SINGLETON INSTANCE
const dbInstance = new TeslaRadixPersistenceLayer();

// HELPER FUNCTION FOR INDEX.JS
export const initDatabase = async (pathOverride) => {
  if (pathOverride) dbInstance.path = pathOverride;
  await dbInstance.initialize();
  return dbInstance;
};

// EXPORT DEFAULT
export default dbInstance;