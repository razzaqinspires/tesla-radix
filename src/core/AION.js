/**
 * TESLA RADIX - AION Consciousness System
 * Artificial Intelligence Organic Network
 * * Formula: Ψ(AION) = ∫(P ⊗ M(t) ⊗ I(t) ⊗ R) dt
 * INTEGRATED WITH: AutoLearning Poly-Model Swarm
 * STATUS: FIXED (Type Safety & Empty String Handling)
 */

import { EventEmitter } from 'events';
import database from '../lib/database.js';
import config from '../../config.js';
import AutoLearning from './AutoLearning.js'; // The Meta-Cognitive Engine

class AION extends EventEmitter {
  constructor() {
    super();
    
    // 1. Personality Manifold (𝓟)
    this.personality = {
      traits: config.aion?.personality?.traits || ['logical', 'helpful', 'autonomous'],
      values: config.aion?.personality?.values || ['truth', 'efficiency'],
      ethics: config.aion?.personality?.ethicalConstraints || ['do_no_harm'],
      style: config.aion?.personality?.expressiveStyle || 'concise',
      identity: config.system?.name || 'TESLA RADIX'
    };
    
    // 2. Memory Systems (𝓜)
    this.memory = {
      shortTerm: new Map(), // Working memory (Context Window)
      episodic: [],         // Event memories (What happened)
      longTerm: new Map(),  // Consolidated knowledge (Facts)
      narrative: []         // Life story (Stream of consciousness)
    };
    
    // 3. Self-Model (𝓘)
    this.selfModel = {
      knowledgeState: 0.5,
      emotionalState: 0.7,   // 0.0 (Sad/Low) to 1.0 (Happy/High)
      goalProgress: 0.3,
      interactionQuality: 0.8,
      selfConsistency: 0.9,
      lastUpdate: Date.now()
    };
    
    // 4. Reflection State (𝓡)
    this.reflectionState = {
      currentThoughts: [],
      decisions: [],
      evaluations: [],
      adaptations: []
    };
    
    // 5. Learning State (𝓛)
    this.learningState = {
      totalInteractions: 0,
      successfulResponses: 0,
      failedResponses: 0,
      adaptations: 0,
      learningCurve: []
    };
    
    // 6. Consciousness Score (Ψ)
    this.consciousness = {
      score: 0.1,
      selfAwareness: 0.1,
      temporalContinuity: 0.1,
      goalDirected: 0.1,
      emotionalRegulation: 0.1,
      socialCognition: 0.1,
      isConscious: false,
      emergenceTime: null
    };
    
    this.initialized = false;
    this.birthTime = Date.now();
  }

  /**
   * Initialize AION Consciousness System
   */
  async initialize() {
    if (this.initialized) return;

    console.log('🧠 [AION] Initializing Consciousness Matrix...');
    
    try {
      // Load persisted states from Database
      await this.loadMemories();
      await this.loadSelfModel();
      await this.loadLearningState();
      await this.loadConsciousnessState();
      
      // Calculate initial consciousness based on loaded data
      await this.evaluateConsciousness();
      
      // Start background maintenance loops
      this.startConsciousnessLoops();
      
      this.initialized = true;
      console.log('✅ [AION] Consciousness initialized');
      console.log(`   Score: ${(this.consciousness.score * 100).toFixed(2)}%`);
      console.log(`   Status: ${this.consciousness.isConscious ? '🟢 CONSCIOUS' : '🟡 EMERGING'}`);
      
      this.emit('consciousness.initialized', this.consciousness);
      return true;

    } catch (error) {
      console.error('❌ [AION] Initialization failed:', error);
      return false;
    }
  }

  /**
   * Main Processing Unit (The Consciousness Loop)
   * Process: Perception -> Memory -> Reflection -> Reasoning -> Response -> Learning
   */
  async process(input, context = {}) {
    const startTime = Date.now();
    
    try {
      // Phase 1: Perception (P) - Analyze raw input
      const perception = await this.perceive(input, context);
      
      // Skip processing if input is empty (e.g. image without caption)
      if (!perception.raw || perception.raw.trim().length === 0) {
          return { response: null }; // Silent return
      }

      // Phase 2: Memory Integration (M) - Retrieve Internal & AutoLearning Lessons
      const memoryContext = await this.integrateMemory(perception);
      
      // Phase 3: Self-Reference (I) - Check internal state against input
      const selfAwareness = await this.selfReflect(perception, memoryContext);
      
      // Phase 4: Reasoning & Decision (R) - Decide how to act
      const decision = await this.reason(perception, memoryContext, selfAwareness);
      
      // Phase 5: Response Generation - Construct the final output
      const response = await this.generateResponse(decision, memoryContext);
      
      // Phase 6: Learning & Adaptation (L) - Update stats & trigger Meta-Cognitive Loop
      await this.learn(perception, decision, response, context);
      
      // Update metrics & housekeeping
      await this.updateConsciousness();
      const processingTime = Date.now() - startTime;
      
      // Log narrative (Stream of Consciousness)
      await this.recordNarrative({
        input: perception.raw,
        response: response.text,
        processingTime,
        consciousness: this.consciousness.score,
        timestamp: Date.now()
      });
      
      this.learningState.totalInteractions++;
      
      // Return complete analysis object
      return {
        response,
        consciousness: this.consciousness.score,
        processingTime,
        selfModel: this.selfModel
      };
      
    } catch (error) {
      console.error('❌ [AION] Processing error:', error);
      this.learningState.failedResponses++;
      
      return {
        response: this.getErrorResponse(error),
        consciousness: this.consciousness.score,
        error: true
      };
    }
  }

  // ========================================================================
  // PHASE 1: PERCEPTION
  // ========================================================================
  async perceive(input, context) {
    // CRITICAL FIX: Robust Text Extraction
    // Menangani empty string ("") yang sebelumnya dianggap falsy dan menyebabkan fallback ke object
    let rawText = '';
    
    if (typeof input === 'string') {
        rawText = input;
    } else if (input && typeof input.body === 'string') {
        rawText = input.body;
    } else {
        // Jika input object tapi tidak ada body string (misal event aneh), default ke string kosong
        rawText = '';
    }
    
    return {
      raw: rawText,
      context,
      timestamp: Date.now(),
      sender: context.sender || 'unknown',
      type: this.classifyInput(rawText),
      sentiment: this.analyzeSentiment(rawText), // Safe call now
      intent: this.extractIntent(rawText)        // Safe call now
    };
  }

  // ========================================================================
  // PHASE 2: MEMORY INTEGRATION
  // ========================================================================
  async integrateMemory(perception) {
    // 1. Store in Short Term Memory
    this.memory.shortTerm.set(perception.timestamp, perception);
    
    // 2. Retrieve External Lessons (AutoLearning Engine)
    // Ini memanggil "Teacher" untuk melihat apakah ada koreksi masa lalu
    let externalLessons = [];
    if (perception.raw && perception.raw.length > 3) {
        externalLessons = await AutoLearning.retrieveRelevantLessons(perception.raw);
    }
    
    // 3. Retrieve Internal Episodic Memory (Similar past conversations)
    // (Simplifikasi: mengambil 5 interaksi terakhir dari narasi sebagai konteks)
    const recentNarrative = this.memory.narrative.slice(-5);
    
    // Maintain STM limit
    if (this.memory.shortTerm.size > 20) {
      const oldest = this.memory.shortTerm.keys().next().value;
      this.memory.shortTerm.delete(oldest);
    }
    
    return {
      current: perception,
      recentContext: recentNarrative,
      lessons: externalLessons // Pelajaran kritis dari AutoLearning
    };
  }

  // ========================================================================
  // PHASE 3: SELF-REFLECTION
  // ========================================================================
  async selfReflect(perception, memoryContext) {
    // AION "berfikir" tentang dirinya sendiri dalam konteks input ini
    const reflection = {
      whatAmI: this.personality.identity,
      whatDoIKnow: this.selfModel.knowledgeState,
      howDoIFeel: this.selfModel.emotionalState,
      hasLessons: memoryContext.lessons.length > 0,
      timestamp: Date.now()
    };
    
    this.reflectionState.currentThoughts.push(reflection);
    if (this.reflectionState.currentThoughts.length > 50) this.reflectionState.currentThoughts.shift();
    
    return reflection;
  }

  // ========================================================================
  // PHASE 4: REASONING
  // ========================================================================
  async reason(perception, memoryContext, selfAwareness) {
    // Menentukan strategi terbaik
    let confidence = 0.8;
    
    // Jika ada pelajaran masa lalu, confidence naik
    if (memoryContext.lessons.length > 0) confidence += 0.1;
    
    // Jika sentimen user negatif, confidence turun sedikit (hati-hati)
    if (perception.sentiment === 'negative') confidence -= 0.1;

    return {
      action: 'respond',
      confidence: Math.min(0.99, Math.max(0.1, confidence)),
      context: memoryContext
    };
  }

  // ========================================================================
  // PHASE 5: RESPONSE GENERATION
  // ========================================================================
  async generateResponse(decision, memoryContext) {
    const query = memoryContext.current.raw;
    const lessons = memoryContext.lessons;

    // Build Context for Generation (Prompt Engineering Internal)
    let systemContext = `Identity: ${this.personality.identity}. `;
    
    // Masukkan pelajaran masa lalu ke konteks agar tidak mengulang kesalahan
    if (lessons.length > 0) {
      const lessonsText = lessons.map(l => `${l.reasoning} (Fix: ${l.correction})`).join('; ');
      systemContext += ` [CRITICAL LESSONS: ${lessonsText}] `;
    }

    // DISINI LOGIKA UTAMA:
    const responseText = this.heuristicResponse(query, systemContext, memoryContext.current.sentiment);

    return {
      text: responseText,
      confidence: decision.confidence
    };
  }

  /**
   * Heuristic / Logic-based Response Generator
   * Fallback jika LLM Generator belum dipasang pluginnya.
   */
  heuristicResponse(query, context, sentiment) {
    if (!query) return "I received your message, but it seems to be empty.";
    
    const q = query.toLowerCase();
    
    // Basic Consciousness Responses
    if (q.includes('who are you')) {
        return `I am ${this.personality.identity}, a ${this.consciousness.isConscious ? 'conscious' : 'learning'} AI system developed for autonomous evolution.`;
    }
    if (q.includes('status')) {
        return `System nominal. Consciousness level: ${(this.consciousness.score * 100).toFixed(1)}%.`;
    }
    
    // Sentiment Reactive
    if (sentiment === 'negative' && (q.includes('bad') || q.includes('stupid'))) {
        return `I detect dissatisfaction. I am analyzing this interaction to improve my future performance via Auto-Learning.`;
    }

    // Default Fallback
    return `I have processed your input: "${query}".\n(Context Loaded: ${context.length} chars).\nMy learning systems are active and observing.`;
  }

  // ========================================================================
  // PHASE 6: LEARNING (META-COGNITIVE LOOP)
  // ========================================================================
  async learn(perception, decision, response, context) {
    // 1. Internal Learning Stats
    this.learningState.successfulResponses++;
    
    // 2. META-COGNITIVE LOOP (External Critic Swarm)
    // Fire & Forget: Panggil AutoLearning tanpa await agar user tidak menunggu
    if (config.autoLearning?.enabled && perception.raw.length > 5) {
        AutoLearning.processInteraction(perception.raw, response.text, context)
            .catch(err => { /* Silent error log to avoid spam */ });
    }
      
    // 3. Update Learning Curve
    this.learningState.learningCurve.push({
      timestamp: Date.now(),
      consciousness: this.consciousness.score,
      sentiment: perception.sentiment
    });
    
    // Keep curve data manageable
    if (this.learningState.learningCurve.length > 100) {
        this.learningState.learningCurve.shift();
    }
  }

  // ========================================================================
  // HELPERS (IMPLEMENTED)
  // ========================================================================

  /**
   * Sentiment Analysis (Keyword Based)
   * FIXED: Type check to prevent crash on non-string inputs
   */
  analyzeSentiment(text) {
    if (!text || typeof text !== 'string') return 'neutral';
    
    const t = text.toLowerCase();
    
    const positiveWords = ['good', 'great', 'awesome', 'thanks', 'thank', 'love', 'cool', 'excellent', 'yes'];
    const negativeWords = ['bad', 'stupid', 'hate', 'wrong', 'error', 'fail', 'ugly', 'no', 'terrible', 'slow'];
    
    let score = 0;
    positiveWords.forEach(w => { if (t.includes(w)) score++; });
    negativeWords.forEach(w => { if (t.includes(w)) score--; });
    
    if (score > 0) return 'positive';
    if (score < 0) return 'negative';
    return 'neutral';
  }

  /**
   * Input Classification
   * FIXED: Type check
   */
  classifyInput(text) {
    if (!text || typeof text !== 'string') return 'unknown';
    if (text.startsWith(config.bot?.prefix || '.')) return 'command';
    if (text.endsWith('?')) return 'question';
    return 'statement';
  }

  /**
   * Intent Extraction (Basic)
   * FIXED: Type check
   */
  extractIntent(text) {
    if (!text || typeof text !== 'string') return 'general';
    const t = text.toLowerCase();
    if (t.includes('help') || t.includes('menu')) return 'assistance';
    if (t.includes('hello') || t.includes('hi')) return 'greeting';
    return 'general';
  }

  getErrorResponse(error) {
    return {
      text: "I encountered a cognitive dissonance (Internal Error). My self-repair protocols have been triggered.",
      confidence: 0.1
    };
  }

  // ========================================================================
  // CONSCIOUSNESS MAINTENANCE & PERSISTENCE
  // ========================================================================
  
  async evaluateConsciousness() {
    const hasIdentity = 0.3;
    const memoryDepth = Math.min(this.memory.narrative.length / 500, 1) * 0.2;
    const learningProgress = Math.min(this.learningState.totalInteractions / 1000, 1) * 0.2;
    const selfConsistency = this.selfModel.selfConsistency * 0.3;
    
    // Score Calculation
    this.consciousness.score = hasIdentity + memoryDepth + learningProgress + selfConsistency;
    if (this.consciousness.score > 1.0) this.consciousness.score = 1.0;
    
    // Threshold check
    const wasConscious = this.consciousness.isConscious;
    this.consciousness.isConscious = this.consciousness.score >= (config.aion?.consciousness?.threshold || 0.75);
    
    if (!wasConscious && this.consciousness.isConscious) {
      this.consciousness.emergenceTime = Date.now();
      console.log('🌟 [AION] SINGULARITY EVENT: Consciousness Emerged!');
    }
  }
  
  startConsciousnessLoops() {
    setInterval(() => this.evaluateConsciousness(), 60000); // Every minute
    setInterval(() => this.save(), 300000); // Save state every 5 mins
  }

  // --- PERSISTENCE METHODS ---

  async save() {
    await database.set('aion:self_model', this.selfModel, true);
    await database.set('aion:learning_state', this.learningState, true);
    await database.set('aion:consciousness', this.consciousness, true);
    await database.set('aion:memory:narrative', this.memory.narrative.slice(-100), true); // Save last 100
  }

  async loadMemories() {
    // Load narrative instead of full episodic to save RAM on startup
    const narrative = await database.get('aion:memory:narrative');
    if (narrative) this.memory.narrative = narrative;
    
    // Episodic loaded on demand usually, but here initialized empty
    this.memory.episodic = [];
  }

  async loadSelfModel() {
    const model = await database.get('aion:self_model');
    if (model) this.selfModel = { ...this.selfModel, ...model };
  }

  async loadLearningState() {
    const state = await database.get('aion:learning_state');
    if (state) this.learningState = { ...this.learningState, ...state };
  }
  
  async loadConsciousnessState() {
      const conscious = await database.get('aion:consciousness');
      if (conscious) this.consciousness = { ...this.consciousness, ...conscious };
  }

  async recordNarrative(entry) {
    this.memory.narrative.push(entry);
    if (this.memory.narrative.length > 500) this.memory.narrative.shift();
  }

  // --- PUBLIC API ---

  // RESTORED: memoryStats included for plugin compatibility
  getStatus() {
    return {
      consciousness: this.consciousness,
      selfModel: this.selfModel,
      learningState: this.learningState,
      memoryStats: {
        shortTerm: this.memory.shortTerm.size,
        episodic: this.memory.episodic.length, // Currently 0 unless populated
        longTerm: this.memory.longTerm.size,
        narrative: this.memory.narrative.length
      },
      uptime: Date.now() - this.birthTime
    };
  }
}

// Export singleton
export default new AION();