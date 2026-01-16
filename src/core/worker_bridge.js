/**
 * TESLA RADIX - Worker Thread Bridge
 * High-Performance Multithreading Orchestrator
 * Manages Visual & Social dimensions without blocking the Main Event Loop.
 */

import { Worker } from 'node:worker_threads';
import { EventEmitter } from 'events';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * WORKER BRIDGE (Individual Worker Manager)
 * Mengelola satu instance worker (misal: hanya Visual, atau hanya Social)
 */
class WorkerBridge extends EventEmitter {
  constructor(workerPath, config = {}) {
    super();
    this.workerPath = workerPath;
    this.config = {
      maxQueue: config.maxQueue || 10,
      timeout: config.timeout || 30000,
      autoRestart: config.autoRestart !== false,
      ...config
    };
    
    this.worker = null;
    this.isReady = false;
    this.queue = [];      // Antrian tugas yang belum dikirim
    this.processing = false;
    this.taskId = 0;      // Counter ID unik untuk setiap tugas
    this.pendingTasks = new Map(); // Peta Promise yang sedang menunggu hasil
  }

  /**
   * Initialize the Worker Thread
   */
  async init() {
    return new Promise((resolve, reject) => {
      try {
        console.log(`[WORKER_BRIDGE] Initializing: ${this.workerPath}`);
        this.worker = new Worker(this.workerPath);
        
        // Listener: Worker Online
        this.worker.once('online', () => {
          // Tunggu pesan 'ready' eksplisit dari worker sebelum dianggap siap
        });

        // Listener: Pesan dari Worker
        this.worker.on('message', (msg) => this.handleWorkerMessage(msg, resolve));
        
        // Listener: Error
        this.worker.on('error', (error) => {
          console.error(`[WORKER_BRIDGE] ☠️ Worker Error (${this.workerPath}):`, error);
          this.emit('worker:error', error);
          if (this.config.autoRestart) this.restart();
        });

        // Listener: Exit
        this.worker.on('exit', (code) => {
          if (code !== 0) {
            console.warn(`[WORKER_BRIDGE] ⚠️ Worker stopped with exit code ${code}`);
            if (this.config.autoRestart) this.restart();
          }
        });
        
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Handle incoming messages from Worker
   */
  handleWorkerMessage(msg, initResolve) {
    // 1. Handshake Awal
    if (msg.type === 'ready') {
      console.log(`[WORKER_BRIDGE] ✓ Worker Connected: ${this.workerPath}`);
      this.isReady = true;
      this.emit('ready');
      if (initResolve) initResolve(true);
      this.processQueue(); // Proses antrian yang tertunda saat restart
    } 
    // 2. Hasil Tugas (Result / Error)
    else if (msg.type === 'result') {
      const task = this.pendingTasks.get(msg.taskId);
      if (task) {
        clearTimeout(task.timeoutTimer); // Matikan timer timeout
        
        if (msg.error) {
          task.reject(new Error(msg.error));
        } else {
          task.resolve(msg.data);
        }
        
        this.pendingTasks.delete(msg.taskId);
      }
      // Lanjut ke tugas berikutnya
      this.processQueue();
    } 
    // 3. Log dari Worker
    else if (msg.type === 'log') {
      const level = msg.level?.toUpperCase() || 'INFO';
      console.log(`[WORKER:${level}] ${msg.message}`);
    }
  }

  /**
   * Execute a task
   */
  async execute(action, data = {}) {
    if (!this.isReady && this.queue.length > this.config.maxQueue) {
      throw new Error('Worker not ready & queue full');
    }

    return new Promise((resolve, reject) => {
      const taskId = ++this.taskId;
      
      // Setup Timeout Safety Mechanism
      const timeoutTimer = setTimeout(() => {
        if (this.pendingTasks.has(taskId)) {
          this.pendingTasks.delete(taskId);
          reject(new Error(`Worker task timeout (${this.config.timeout}ms)`));
        }
      }, this.config.timeout);

      const task = {
        id: taskId,
        action, // Nama fungsi di worker (misal: 'generate-welcome')
        data,   // Payload data
        resolve,
        reject,
        timeoutTimer
      };

      this.queue.push(task);
      
      // Coba proses segera
      if (this.isReady) {
        this.processQueue();
      }
    });
  }

  /**
   * Internal Queue Processor
   */
  processQueue() {
    // Jangan proses jika worker mati atau antrian kosong
    if (!this.isReady || this.queue.length === 0) return;

    // Ambil tugas terdepan
    const task = this.queue.shift();
    
    // Simpan ke map pending untuk menunggu balasan
    this.pendingTasks.set(task.id, task);
    
    // Kirim ke worker thread
    this.worker.postMessage({
      taskId: task.id,
      type: task.action, // Kompatibilitas dengan visual.js baru
      action: task.action, // Kompatibilitas dengan social.js lama
      data: task.data
    });
  }

  /**
   * Restart Worker (Self-Healing)
   */
  async restart() {
    console.log('[WORKER_BRIDGE] 🔄 Restarting worker sequence...');
    
    // Matikan worker lama
    if (this.worker) {
      await this.worker.terminate();
    }
    
    // Reject semua tugas yang sedang pending (fail fast)
    for (const [id, task] of this.pendingTasks) {
      clearTimeout(task.timeoutTimer);
      task.reject(new Error('Worker restarted during execution'));
    }
    this.pendingTasks.clear();
    
    this.isReady = false;
    
    // Tunggu sebentar lalu init ulang
    setTimeout(() => this.init(), 1000);
  }

  /**
   * Get Statistics
   */
  getStats() {
    return {
      ready: this.isReady,
      queueSize: this.queue.length,
      pendingCount: this.pendingTasks.size
    };
  }

  /**
   * Terminate
   */
  async terminate() {
    if (this.worker) {
      await this.worker.terminate();
      this.isReady = false;
    }
  }
}

/**
 * WORKER MANAGER (Orchestrator)
 * Singleton yang mengelola semua bridge.
 */
class WorkerManager extends EventEmitter {
  constructor() {
    super();
    this.workers = new Map();
    this.config = {};
  }

  /**
   * Register a new dimension (worker)
   */
  async register(name, workerPath, config = {}) {
    this.config = { ...this.config, ...config }; 
    
    const bridge = new WorkerBridge(workerPath, config);
    await bridge.init();
    
    this.workers.set(name, bridge);
    return bridge;
  }

  /**
   * Get worker instance
   */
  get(name) {
    const worker = this.workers.get(name);
    if (!worker) throw new Error(`Worker dimension '${name}' not initialized`);
    return worker;
  }

  /**
   * Main Execute Method
   */
  async execute(workerName, action, data = {}) {
    return await this.get(workerName).execute(action, data);
  }

  // ===========================================================================
  // LEGACY ALIASES (PRESERVED FOR COMPATIBILITY)
  // ===========================================================================

  /**
   * Alias for execute (used by many plugins)
   */
  async executeTask(workerName, action, data = {}) {
    return this.execute(workerName, action, data);
  }

  /**
   * Alias for termination (used by index.js in older versions)
   */
  async collapseAllDimensions() {
    return this.terminateAll();
  }

  // ===========================================================================
  // SPECIFIC HELPERS (PLUGINS DEPENDENCY)
  // ===========================================================================

  /**
   * Helper: Instagram Login
   */
  async instagramLogin(username, password) {
    return this.execute('social', 'login', { username, password });
  }

  /**
   * Helper: Instagram Post
   * Used by register.js and profile.js
   */
  async instagramPost(buffer, caption) {
    return this.execute('social', 'publish', { 
      file: buffer, 
      caption 
    });
  }

  // ===========================================================================
  // SYSTEM MANAGEMENT
  // ===========================================================================

  getAllStats() {
    const stats = {};
    for (const [name, worker] of this.workers) {
      stats[name] = worker.getStats();
    }
    return stats;
  }

  async terminateAll() {
    console.log('[WORKER_MANAGER] Collapsing all dimensions...');
    const promises = [];
    for (const worker of this.workers.values()) {
      promises.push(worker.terminate());
    }
    await Promise.all(promises);
    this.workers.clear();
  }
}

// SINGLETON EXPORT
// Kita export instance sebagai default agar state terjaga di seluruh aplikasi
const workerManager = new WorkerManager();

export { WorkerBridge, WorkerManager };
export default workerManager;