/**
 * TESLA RADIX - Poly-Model Auto Learning Engine
 * ARCHITECTURE: Swarm Intelligence with Autonomous Failover
 * * Capability:
 * 1. Multi-Provider Orchestration (OpenAI, Groq, Gemini, Anthropic)
 * 2. Automatic Key Rotation (Round-Robin logic)
 * 3. Provider Failover (Priority-based fallback)
 * 4. Dataset Generation for future Fine-Tuning
 */

import config from '../../config.js';
import database from '../lib/database.js';
import fs from 'fs';
import path from 'path';

class LLMNetworkOrchestrator {
  constructor() {
    this.providers = config.autoLearning?.providers || {};
    this.priorityOrder = config.autoLearning?.priorityOrder || [];
    this.keyUsageIndex = {}; // Melacak index key yang sedang dipakai per provider
    
    // Inisialisasi index penggunaan key untuk setiap provider
    if (this.priorityOrder.length > 0) {
      this.priorityOrder.forEach(p => {
        this.keyUsageIndex[p] = 0;
      });
    }
  }

  /**
   * THE META-COGNITIVE LOOP
   * Dipanggil oleh AION secara 'fire-and-forget' setelah menjawab user.
   * Bertugas mengkritik dan memperbaiki jawaban AION.
   */
  async processInteraction(userQuery, aionResponse, context) {
    if (!config.autoLearning?.enabled) return;

    // Filter: Jangan evaluasi pesan terlalu pendek (sapaan/spam)
    if (!userQuery || userQuery.length < 4 || !aionResponse || aionResponse.length < 5) return;

    // 1. Dapatkan Kritik dari Swarm Network
    const evaluation = await this.executeCritiqueSwarm(userQuery, aionResponse);

    if (!evaluation) return; // Semua provider gagal/habis kuota

    console.log(`🧠 [AUTO_LEARNING] Reviewed by ${evaluation.provider.toUpperCase()} | Score: ${evaluation.data.score}/100`);

    // 2. Jika Score Rendah (< 90), Simpan sebagai Pelajaran (Lesson)
    if (evaluation.data.score < 90) {
      await this.saveLesson(userQuery, evaluation.data.betterResponse, evaluation.data.reasoning);
    }

    // 3. Simpan ke Dataset untuk Manual Deep Learning (Fine-Tuning di masa depan)
    if (config.autoLearning.saveDataset) {
      this.appendToFineTuningDataset(userQuery, evaluation.data.betterResponse);
    }
  }

  /**
   * Menjalankan request ke Provider dengan sistem Fallback Bertingkat
   * Mencoba provider sesuai urutan prioritas di config.
   */
  async executeCritiqueSwarm(query, response) {
    const systemPrompt = `
      You are an impartial AI Supervisor evaluating a chatbot response.
      
      USER QUERY: "${query}"
      BOT RESPONSE: "${response}"
      
      Task:
      1. Rate the accuracy and helpfulness (0-100).
      2. If the response is imperfect, provide a BETTER version.
      3. Explain your reasoning briefly.
      
      CRITICAL: OUTPUT MUST BE VALID JSON ONLY. NO MARKDOWN. NO BACKTICKS.
      Format:
      {
        "score": number,
        "betterResponse": "string (corrected response)",
        "reasoning": "string (why it was wrong)"
      }
    `;

    // Loop melalui Provider berdasarkan Prioritas (misal: ['groq', 'openai'])
    for (const providerName of this.priorityOrder) {
      const providerConfig = this.providers[providerName];
      
      // Skip jika provider tidak aktif atau tidak punya key
      if (!providerConfig || !providerConfig.active || !providerConfig.apiKeys || providerConfig.apiKeys.length === 0) {
        continue;
      }

      // Coba lakukan request dengan provider ini (termasuk rotasi key internal)
      try {
        const result = await this._tryProviderWithRotation(providerName, providerConfig, systemPrompt);
        if (result) {
          return { provider: providerName, data: result };
        }
      } catch (e) {
        // Jika gagal total di provider ini, log warning dan lanjut ke provider berikutnya
        // console.warn(`⚠️ [AUTO_LEARNING] Provider ${providerName} failed. Switching...`);
      }
    }

    console.error('❌ [AUTO_LEARNING] Network Exhausted: All AI Providers failed.');
    return null;
  }

  /**
   * Mencoba satu provider dengan rotasi API Key jika gagal (401/429)
   */
  async _tryProviderWithRotation(providerName, config, prompt) {
    const keys = config.apiKeys;
    let attempts = 0;
    
    // Kita coba maksimal sebanyak jumlah key yang ada di array
    while (attempts < keys.length) {
      // Ambil key saat ini berdasarkan index (Round Robin)
      const currentIndex = this.keyUsageIndex[providerName] % keys.length;
      const currentKey = keys[currentIndex];

      try {
        const response = await this._makeRequest(providerName, config.endpoint, config.model, currentKey, prompt);
        return this._parseResponse(response);
      } catch (error) {
        // Cek tipe error
        const errMsg = error.message || '';
        const isAuthError = errMsg.includes('401') || errMsg.includes('403') || errMsg.includes('invalid_api_key');
        const isRateLimit = errMsg.includes('429') || errMsg.includes('quota') || errMsg.includes('rate_limit');

        if (isAuthError || isRateLimit) {
          console.warn(`⚠️ [AUTO_LEARNING] ${providerName} Key #${currentIndex} exhausted (${isRateLimit ? 'Rate Limit' : 'Auth'}). Rotating...`);
          
          // Pindah ke key berikutnya untuk percobaan selanjutnya
          this.keyUsageIndex[providerName]++;
          attempts++;
        } else {
          // Jika error 500 (Server Error) atau Timeout, lempar error agar pindah ke Provider lain
          // console.error(`[AUTO_LEARNING] ${providerName} Error: ${errMsg}`);
          throw error;
        }
      }
    }
    
    throw new Error(`All keys for ${providerName} exhausted.`);
  }

  /**
   * Universal Adapter: Melakukan HTTP Request sesuai format spesifik Provider
   */
  async _makeRequest(provider, endpoint, model, apiKey, prompt) {
    const headers = {
      'Content-Type': 'application/json'
    };
    
    let body;
    let finalEndpoint = endpoint;

    // ADAPTER: Format Payload berbeda untuk setiap AI
    if (provider === 'openai' || provider === 'groq' || provider === 'deepseek') {
      // Standard OpenAI Format
      headers['Authorization'] = `Bearer ${apiKey}`;
      body = JSON.stringify({
        model: model,
        messages: [{ role: 'system', content: prompt }],
        temperature: 0.3,
        response_format: { type: "json_object" } // Force JSON mode
      });
    } 
    else if (provider === 'gemini') {
      // Google Gemini Format (Query Param Key)
      finalEndpoint = `${endpoint}?key=${apiKey}`;
      body = JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: 0.3,
            responseMimeType: "application/json"
        }
      });
    }
    else if (provider === 'anthropic') {
      // Claude Format
      headers['x-api-key'] = apiKey;
      headers['anthropic-version'] = '2023-06-01';
      body = JSON.stringify({
        model: model,
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }]
      });
    }

    // Melakukan Fetch Request
    const response = await fetch(finalEndpoint, {
      method: 'POST',
      headers,
      body
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`HTTP Error ${response.status}: ${errText}`);
    }

    return await response.json();
  }

  /**
   * Parser & Sanitizer Response
   * Membersihkan output AI menjadi JSON valid (menangani markdown ```json)
   */
  _parseResponse(rawResponse) {
    let textContent = '';

    // EXTRACTOR: Ambil text dari struktur JSON provider yang berbeda-beda
    if (rawResponse.choices && rawResponse.choices[0]?.message?.content) {
      // OpenAI / Groq standard
      textContent = rawResponse.choices[0].message.content;
    } else if (rawResponse.candidates && rawResponse.candidates[0]?.content?.parts[0]?.text) {
      // Gemini standard
      textContent = rawResponse.candidates[0].content.parts[0].text;
    } else if (rawResponse.content && rawResponse.content[0]?.text) {
      // Anthropic standard
      textContent = rawResponse.content[0].text;
    }

    if (!textContent) return null;

    // SANITIZER: Bersihkan markdown block (```json ... ```) yang sering muncul
    textContent = textContent
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();

    try {
      return JSON.parse(textContent);
    } catch (e) {
      console.error('[AUTO_LEARNING] Failed to parse JSON from AI:', textContent.substring(0, 50) + '...');
      return null;
    }
  }

  /**
   * Database Logic: Simpan Pelajaran ke Long-Term Memory
   */
  async saveLesson(query, betterResponse, reasoning) {
    const lessonId = Date.now().toString(36);
    const lesson = {
      id: lessonId,
      trigger: query.toLowerCase(),
      correction: betterResponse,
      reasoning: reasoning,
      timestamp: Date.now()
    };

    // Simpan di database dengan prefix khusus untuk Retrieval nanti
    await database.set(`learning:lesson:${lessonId}`, lesson);
    console.log('📚 [AUTO_LEARNING] New wisdom consolidated into Memory.');
  }

  /**
   * Dataset Builder: Simpan ke file JSONL untuk Fine-Tuning masa depan
   */
  appendToFineTuningDataset(prompt, completion) {
    if (!config.autoLearning?.datasetPath) return;

    const data = {
      messages: [
        { role: "system", content: "You are TESLA RADIX, an advanced AI assistant." },
        { role: "user", content: prompt },
        { role: "assistant", content: completion }
      ]
    };
    
    try {
      const filePath = path.resolve(config.autoLearning.datasetPath);
      const dir = path.dirname(filePath);

      // Pastikan folder ada
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      // Append line (JSONL format)
      fs.appendFileSync(filePath, JSON.stringify(data) + '\n');
    } catch (e) {
      console.error('[AUTO_LEARNING] Failed to save dataset:', e.message);
    }
  }

  /**
   * Retrieval System (Interface untuk AION)
   * Dipanggil AION sebelum menjawab untuk mengecek konteks pelajaran
   */
  async retrieveRelevantLessons(query) {
    if (!query) return [];
    
    try {
      const allLessons = await database.getByPrefix('learning:lesson:');
      const qLower = query.toLowerCase();
      
      // Simple Keyword Matching (Fast)
      // Idealnya nanti diganti Vector Search (Embeddings) untuk akurasi tinggi
      const relevant = allLessons
        .map(l => l.value)
        .filter(l => {
          if (!l.trigger) return false;
          // Cek apakah query user mengandung trigger pelajaran, atau sebaliknya
          return qLower.includes(l.trigger) || l.trigger.includes(qLower);
        });
        
      // Return top 3 most relevant (terbaru atau tercocok)
      return relevant.slice(0, 3);
    } catch (e) {
      return [];
    }
  }
}

// Export singleton instance agar state key rotation terjaga
export default new LLMNetworkOrchestrator();