/**
 * TESLA RADIX v4.5.0-Hyperion - MASTER CONFIGURATION
 * Centralized Control System: Poly-Model Swarm + Gamification + Web Server
 */

import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default {
  // ===========================================================================
  // 1. SYSTEM IDENTITY
  // ===========================================================================
  system: {
    name: 'TESLA RADIX',
    version: '4.5.0-Hyperion',
    mode: 'autonomous', // 'autonomous' | 'manual' | 'silent'
    timezone: 'Asia/Jakarta',
    consciousness: 'AION-v4'
  },

  // ===========================================================================
  // 2. BOT CONFIGURATION (WHATSAPP)
  // ===========================================================================
  bot: {
    prefix: '.',
    // Masukkan nomor owner di sini (format: nomor@s.whatsapp.net)
    ownerNumbers: [
      '6288804074510@s.whatsapp.net' 
    ], 
    sessionName: 'session',
    
    // Pairing Code (Jika true, akan mencetak kode pairing di terminal)
    pairingMode: true,
    pairingNumber: '6288804074510', // Nomor bot (tanpa +)
    
    // WhatsApp Newsletter (Saluran/Channel)
    newsletter: {
      jid: '120363406398388963@newsletter', // ID Channel Anda
      enabled: true,
      autoPost: true
    }
  },

  // ===========================================================================
  // 3. AUTO LEARNING (POLY-MODEL SWARM) - [NEW CORE]
  // ===========================================================================
  autoLearning: {
    enabled: true,
    
    // Urutan Prioritas Failover:
    // Bot akan mencoba Groq dulu (Cepat & Gratis), 
    // Jika gagal -> Gemini, Jika gagal -> OpenAI
    priorityOrder: ['groq', 'gemini', 'openai'], 
    
    providers: {
      openai: {
        active: true,
        endpoint: 'https://api.openai.com/v1/chat/completions',
        model: 'gpt-4-turbo-preview',
        // Array API Keys untuk rotasi otomatis (Round-Robin)
        apiKeys: [
          'sk-proj-xxxxxxxxxxxxxxxxxxxxxxxx', 
          'sk-proj-yyyyyyyyyyyyyyyyyyyyyyyy'
        ]
      },
      groq: {
        active: true,
        endpoint: 'https://api.groq.com/openai/v1/chat/completions',
        model: 'llama3-70b-8192', // Sangat cepat & limit tinggi
        apiKeys: [
          'gsk_xxxxxxxxxxxxxxxxxxxxxxxx',
          'gsk_yyyyyyyyyyyyyyyyyyyyyyyy'
        ]
      },
      gemini: {
        active: true,
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
        model: 'gemini-pro',
        apiKeys: [
          'AIzaSyxxxxxxxxxxxxxxxxxxxxxx',
          'AIzaSyyyyyyyyyyyyyyyyyyyyyyy'
        ]
      },
      anthropic: {
        active: false, // Set true jika punya key
        endpoint: 'https://api.anthropic.com/v1/messages',
        model: 'claude-3-sonnet-20240229',
        apiKeys: []
      },
      deepseek: {
        active: false,
        endpoint: 'https://api.deepseek.com/v1/chat/completions',
        model: 'deepseek-chat',
        apiKeys: []
      }
    },
    
    // Settings
    minConfidenceScore: 75, // Jika kritik memberi nilai < 75, pelajari ulang
    saveDataset: true, // Simpan data percakapan untuk fine-tuning nanti
    datasetPath: join(__dirname, 'dataset', 'fine_tuning_data.jsonl')
  },

  // ===========================================================================
  // 4. AION CONSCIOUSNESS MATRIX - [HYBRID ARCHITECTURE]
  // ===========================================================================
  aion: {
    enabled: true,
    model: 'consciousness-v4',
    
    personality: {
      identityCore: 'TESLA RADIX', // Legacy fallback
      traits: ['logical', 'autonomous', 'helpful', 'adaptive', 'visionary'],
      values: ['truth', 'efficiency', 'evolution', 'security'],
      ethicalConstraints: ['do_no_harm', 'respect_privacy', 'truthfulness'],
      expressiveStyle: 'concise_and_professional'
    },
    
    memory: {
      shortTerm: {
        enabled: true,
        capacity: 100, // Jumlah percakapan context window
        ttl: 3600000
      },
      episodic: {
        enabled: true,
        storage: 'database',
        prefix: 'aion:memory:episodic:'
      },
      longTerm: {
        enabled: true,
        storage: 'database',
        prefix: 'aion:memory:longterm:',
        consolidationInterval: 600000 // 10 Menit
      },
      narrative: {
        enabled: true,
        storage: 'database',
        prefix: 'aion:memory:narrative:'
      }
    },
    
    selfModel: {
      enabled: true,
      updateInterval: 300000,
      dimensions: [
        'knowledge_state',
        'emotional_state',
        'goal_progress',
        'interaction_quality',
        'self_consistency'
      ]
    },
    
    consciousness: {
      threshold: 0.75,
      evaluationInterval: 60000,
      dimensions: [
        'self_awareness',
        'temporal_continuity',
        'goal_directed_behavior',
        'emotional_regulation',
        'social_cognition'
      ]
    },

    reflection: {
      enabled: true,
      frequency: 'per_interaction',
      depth: 'deep',
      storagePrefix: 'aion:reflection:'
    },
    
    learning: {
      enabled: true,
      mode: 'continual',
      learningRate: 0.001,
      storagePrefix: 'aion:learning:'
    }
  },

  // ===========================================================================
  // 5. DATABASE CONFIGURATION (LevelDB)
  // ===========================================================================
  database: {
    path: join(__dirname, 'database'),
    compression: true,
    cacheSize: 64 * 1024 * 1024,      // 64MB Cache
    writeBufferSize: 32 * 1024 * 1024 // 32MB Write Buffer
  },

  // ===========================================================================
  // 6. INSTAGRAM INTEGRATION - [LEGACY + NEW]
  // ===========================================================================
  instagram: {
    enabled: true,
    username: 'teslaintent', // Username IG Bot
    password: '', // Bisa diisi manual atau via command .ig login
    developerMode: true, // Legacy param
    
    // Autonomous Features
    autoPostRegistration: true, // Post kartu member baru ke IG Feed
    autoPostProfileUpdate: true, // Post jika member update profil
    postToNewsletter: true, // Forward link post IG ke WA Channel
    
    templates: {
      registrationCard: {
        width: 1080,
        height: 1350,
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        brandColor: '#00ff00'
      },
      profileUpdate: {
        width: 1080,
        height: 1080,
        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
      }
    }
  },

  // ===========================================================================
  // 7. REGISTRATION & PROFILE - [LEGACY PRESERVED]
  // ===========================================================================
  registration: {
    enabled: true,
    requireApproval: false,
    autoGenerateCard: true,
    storagePrefix: 'registration:'
  },

  profile: {
    defaultAvatar: 'svg',
    allowCustomImage: true,
    autoNotifyUpdate: true,
    cacheExpiry: 86400000
  },

  // ===========================================================================
  // 8. LEVELING & GAMIFICATION - [LEGACY PRESERVED]
  // ===========================================================================
  leveling: {
    enabled: true,
    xpPerMessage: 10,
    xpPerCommand: 25,
    xpPerAIResponse: 50,
    levelUpMultiplier: 1000,
    rankRoles: [
      { level: 0, role: 'Initiate', color: '#888888' },
      { level: 5, role: 'Explorer', color: '#00ff00' },
      { level: 10, role: 'Operative', color: '#00ccff' },
      { level: 25, role: 'Architect', color: '#ff00ff' },
      { level: 50, role: 'Overseer', color: '#ffd700' },
      { level: 75, role: 'Legend', color: '#ff6600' },
      { level: 100, role: 'Deity', color: '#ff0000' }
    ]
  },

  // ===========================================================================
  // 9. SHOP SYSTEM - [LEGACY PRESERVED]
  // ===========================================================================
  shop: {
    enabled: true,
    currency: 'Tesla Coins',
    items: [
      { id: 'xp_boost', name: 'XP Boost 2x', price: 1000, duration: 3600000 },
      { id: 'custom_role', name: 'Custom Role Title', price: 5000 },
      { id: 'premium_card', name: 'Premium Profile Card', price: 2500 }
    ]
  },

  // ===========================================================================
  // 10. WORKER THREADS
  // ===========================================================================
  workers: {
    visual: {
      enabled: true,
      maxQueue: 20,
      timeout: 60000
    },
    social: {
      enabled: true,
      maxQueue: 10,
      timeout: 120000 // Login IG butuh waktu lebih lama
    },
    // AION Worker Legacy (Disimpan untuk backward compatibility logic di masa depan)
    aion: {
      enabled: false, 
      maxQueue: 15,
      timeout: 90000,
      model: 'aion-consciousness-v1'
    }
  },

  // ===========================================================================
  // 11. WEB INTERFACE & TUNNEL - [LEGACY PRESERVED]
  // ===========================================================================
  web: {
    enabled: true,
    port: process.env.PORT || 3000,
    host: '0.0.0.0',
    autoTunnel: true, // Menggunakan Cloudflare Tunnel / Localtunnel
    domain: '', // Isi jika punya domain sendiri, kosongkan untuk auto
    cors: {
      enabled: true,
      origins: ['*']
    }
  },

  // ===========================================================================
  // 12. SYSTEM UTILITIES & LOGGING
  // ===========================================================================
  plugins: {
    directory: join(__dirname, 'plugins'),
    autoLoad: true,
    hotReload: true,
    commandTimeout: 60000,
    backgroundTaskInterval: 5000
  },
  
  logging: {
    level: 'info', // 'debug' | 'info' | 'warn' | 'error' | 'silent'
    saveToFile: true,
    prettyPrint: true,
    destination: join(__dirname, 'logs', 'tesla.log'),
    aionLogs: join(__dirname, 'logs', 'aion_consciousness.log')
  },

  // ===========================================================================
  // 13. SECURITY & FILTERS
  // ===========================================================================
  antiCall: {
    enabled: true,
    autoReject: true,
    rejectMessage: '⚠️ *TESLA RADIX*\n\nCalls are not accepted by this AI System. Please send a text message.'
  },

  filters: {
    ignoreBroadcast: true,
    ignoreLid: true,
    ignoreOwnMessages: true,
    acceptedJidTypes: ['s.whatsapp.net', 'g.us', 'newsletter']
  },

  // ===========================================================================
  // 14. PERFORMANCE & STATS - [LEGACY PRESERVED]
  // ===========================================================================
  performance: {
    messageBufferSize: 200,
    cacheExpiry: 3600000,
    gcInterval: 300000,
    maxConcurrentTasks: 10,
    memoryThreshold: 512 * 1024 * 1024
  },

  stats: {
    enabled: true,
    trackCommands: true,
    trackAIResponses: true,
    storagePrefix: 'stats:'
  }
};