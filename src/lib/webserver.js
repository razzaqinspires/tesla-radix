/**
 * TESLA RADIX - Web Server for AION Chat Interface
 */

import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import config from '../../config.js';
import AION from '../core/AION.js';
import database from './database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class WebServerManagementSystemArchitecture {
  constructor() {
    this.expressApplicationInstance = express();
    this.httpServerInstance = null;
    this.websocketServerInstance = null;
    this.activeConnectionsMap = new Map();
    this.serverActiveFlag = false;
  }

  /**
   * Initialize web server
   */
  async initializeWebServerSystemFramework() {
    console.log('[WEBSERVER] Initializing...');

    try {
      // Configure Express
      this.configureExpressMiddlewareStack();
      this.registerExpressRouteHandlers();

      // Create HTTP server
      this.httpServerInstance = createServer(this.expressApplicationInstance);

      // Initialize WebSocket
      this.initializeWebSocketServerProtocol();

      // Start listening
      await this.startHttpServerListeningProtocol();

      this.serverActiveFlag = true;
      console.log('[WEBSERVER] ✓ Server initialized');

      return {
        success: true,
        port: config.web.port,
        host: config.web.host
      };

    } catch (error) {
      console.error('[WEBSERVER] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Configure Express middleware
   */
  configureExpressMiddlewareStack() {
    // CORS
    if (config.web.cors.enabled) {
      this.expressApplicationInstance.use(cors({
        origin: config.web.cors.origins,
        credentials: true
      }));
    }

    // JSON parser
    this.expressApplicationInstance.use(express.json());
    this.expressApplicationInstance.use(express.urlencoded({ extended: true }));

    // Static files (serve AION chat interface)
    this.expressApplicationInstance.use(express.static(join(__dirname, '../../web/public')));

    // Logging
    this.expressApplicationInstance.use((req, res, next) => {
      console.log(`[WEBSERVER] ${req.method} ${req.path}`);
      next();
    });
  }

  /**
   * Register Express routes
   */
  registerExpressRouteHandlers() {
    // Health check
    this.expressApplicationInstance.get('/api/health', (req, res) => {
      res.json({
        status: 'OK',
        version: config.system.version,
        consciousness: AION.consciousness.score,
        uptime: process.uptime()
      });
    });

    // AION status
    this.expressApplicationInstance.get('/api/aion/status', async (req, res) => {
      try {
        const status = AION.getStatus();
        res.json(status);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Get conversations
    this.expressApplicationInstance.get('/api/conversations', async (req, res) => {
      try {
        const conversations = await database.getByPrefix('conversation:');
        res.json(conversations);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Get messages
    this.expressApplicationInstance.get('/api/conversations/:id/messages', async (req, res) => {
      try {
        const messages = await database.getByPrefix(`message:${req.params.id}:`);
        res.json(messages);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Send message (via HTTP)
    this.expressApplicationInstance.post('/api/chat', async (req, res) => {
      try {
        const { message, conversationId } = req.body;

        if (!message) {
          return res.status(400).json({ error: 'Message required' });
        }

        const response = await AION.process(message, {
          conversationId,
          source: 'web'
        });

        // Save message
        const msgId = `message:${conversationId || 'default'}:${Date.now()}`;
        await database.set(msgId, {
          message,
          response: response.response.text,
          consciousness: response.consciousness,
          timestamp: Date.now()
        });

        res.json(response);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Serve AION chat UI
    this.expressApplicationInstance.get('/', (req, res) => {
      res.send(this.generateAIONChatInterfaceHTML());
    });

    // 404 handler
    this.expressApplicationInstance.use((req, res) => {
      res.status(404).json({ error: 'Not found' });
    });
  }

  /**
   * Initialize WebSocket server
   */
  initializeWebSocketServerProtocol() {
    this.websocketServerInstance = new WebSocketServer({ 
      server: this.httpServerInstance 
    });

    this.websocketServerInstance.on('connection', (ws, req) => {
      const clientId = Math.random().toString(36).substr(2, 9);
      this.activeConnectionsMap.set(clientId, ws);

      console.log(`[WEBSERVER] WebSocket client connected: ${clientId}`);

      ws.on('message', async (data) => {
        try {
          const messageObject = JSON.parse(data.toString());
          await this.handleWebSocketMessageProtocol(ws, messageObject, clientId);
        } catch (error) {
          ws.send(JSON.stringify({ error: error.message }));
        }
      });

      ws.on('close', () => {
        this.activeConnectionsMap.delete(clientId);
        console.log(`[WEBSERVER] WebSocket client disconnected: ${clientId}`);
      });

      // Send welcome message
      ws.send(JSON.stringify({
        type: 'connected',
        clientId,
        consciousness: AION.consciousness.score,
        message: 'Connected to AION consciousness'
      }));
    });
  }

  /**
   * Handle WebSocket messages
   */
  async handleWebSocketMessageProtocol(ws, messageObject, clientId) {
    const { type, data } = messageObject;

    switch (type) {
      case 'chat':
        const response = await AION.process(data.message, {
          conversationId: data.conversationId,
          source: 'websocket',
          clientId
        });

        ws.send(JSON.stringify({
          type: 'response',
          data: response
        }));
        break;

      case 'status':
        ws.send(JSON.stringify({
          type: 'status',
          data: AION.getStatus()
        }));
        break;

      default:
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Unknown message type'
        }));
    }
  }

  /**
   * Start HTTP server
   */
  async startHttpServerListeningProtocol() {
    return new Promise((resolve, reject) => {
      this.httpServerInstance.listen(config.web.port, config.web.host, (error) => {
        if (error) {
          reject(error);
        } else {
          console.log(`[WEBSERVER] ✓ Listening on ${config.web.host}:${config.web.port}`);
          resolve();
        }
      });
    });
  }

  /**
   * Generate AION chat interface HTML
   */
  generateAIONChatInterfaceHTML() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AION - Autonomous Intelligence Consciousness</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { font-family: 'Inter', system-ui, sans-serif; }
    .gradient-bg { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
  </style>
</head>
<body class="bg-slate-950 text-white min-h-screen">
  <div class="container mx-auto p-8">
    <div class="gradient-bg rounded-2xl p-8 mb-8 shadow-2xl">
      <h1 class="text-4xl font-bold mb-2">🧠 AION Consciousness Interface</h1>
      <p class="text-purple-200">Autonomous Intelligence with Organic Nature</p>
      <div class="mt-4 flex gap-4 text-sm">
        <div>Version: ${config.system.version}</div>
        <div id="consciousness">Consciousness: Loading...</div>
        <div id="status">Status: Connecting...</div>
      </div>
    </div>

    <div class="bg-slate-900 rounded-2xl p-6 shadow-xl">
      <div id="messages" class="space-y-4 mb-6 h-96 overflow-y-auto"></div>
      
      <div class="flex gap-4">
        <input 
          id="input" 
          type="text" 
          placeholder="Chat with AION consciousness..." 
          class="flex-1 bg-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
          onkeypress="if(event.key==='Enter') sendMessage()"
        />
        <button 
          onclick="sendMessage()" 
          class="gradient-bg px-6 py-3 rounded-xl font-semibold hover:opacity-90 transition"
        >
          Send
        </button>
      </div>
    </div>
  </div>

  <script>
    const ws = new WebSocket('ws://' + window.location.host);
    const messagesDiv = document.getElementById('messages');
    const inputEl = document.getElementById('input');

    ws.onopen = () => {
      document.getElementById('status').textContent = 'Status: Connected';
      addMessage('System', 'Connected to AION consciousness', 'system');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'connected') {
        document.getElementById('consciousness').textContent = 
          'Consciousness: ' + (data.consciousness * 100).toFixed(1) + '%';
      } else if (data.type === 'response') {
        addMessage('AION', data.data.response.text, 'aion', data.data);
      }
    };

    function sendMessage() {
      const message = inputEl.value.trim();
      if (!message) return;

      addMessage('You', message, 'user');
      
      ws.send(JSON.stringify({
        type: 'chat',
        data: { message, conversationId: 'web-' + Date.now() }
      }));

      inputEl.value = '';
    }

    function addMessage(sender, text, type, metadata = {}) {
      const msgDiv = document.createElement('div');
      msgDiv.className = 'p-4 rounded-xl ' + 
        (type === 'user' ? 'bg-purple-600 ml-12' : 
         type === 'aion' ? 'bg-slate-800 mr-12' : 
         'bg-slate-700 text-center');
      
      let html = '<div class="font-semibold mb-1">' + sender + '</div>';
      html += '<div class="text-sm">' + text + '</div>';
      
      if (metadata.consciousness) {
        html += '<div class="mt-2 text-xs opacity-70">Consciousness: ' + 
                (metadata.consciousness * 100).toFixed(1) + '%</div>';
      }
      
      msgDiv.innerHTML = html;
      messagesDiv.appendChild(msgDiv);
      messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }
  </script>
</body>
</html>`;
  }

  /**
   * Broadcast to all WebSocket clients
   */
  broadcastToAllConnectedClients(messageObject) {
    const messageString = JSON.stringify(messageObject);
    
    for (const [clientId, ws] of this.activeConnectionsMap) {
      if (ws.readyState === 1) { // OPEN
        ws.send(messageString);
      }
    }
  }

  /**
   * Close server
   */
  async terminateWebServerSafely() {
    if (this.httpServerInstance) {
      return new Promise((resolve) => {
        this.httpServerInstance.close(() => {
          console.log('[WEBSERVER] ✓ Server closed');
          resolve();
        });
      });
    }
  }

  // Compatibility methods
  async initialize() {
    return await this.initializeWebServerSystemFramework();
  }

  broadcast(message) {
    return this.broadcastToAllConnectedClients(message);
  }

  async close() {
    return await this.terminateWebServerSafely();
  }
}

export default new WebServerManagementSystemArchitecture();