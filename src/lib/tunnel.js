/**
 * TESLA RADIX - Auto Tunnel System
 * Creates cloudflare tunnel automatically if domain not set
 */

import localtunnel from 'localtunnel';
import config from '../../config.js';

class AutomaticTunnelManagementSystemOrchestrator {
  constructor() {
    this.tunnelConnectionInstance = null;
    this.publicUrlString = null;
    this.tunnelActiveFlag = false;
    this.reconnectionAttemptsCounter = 0;
    this.maximumReconnectionAttempts = 5;
  }

  /**
   * Initialize tunnel system
   */
  async initializeTunnelSystemFramework() {
    if (config.web.domain && config.web.domain.length > 0) {
      console.log('[TUNNEL] Domain configured, tunnel not needed');
      this.publicUrlString = config.web.domain;
      return {
        success: true,
        url: config.web.domain,
        tunnel: false
      };
    }

    if (!config.web.autoTunnel) {
      console.log('[TUNNEL] Auto-tunnel disabled');
      this.publicUrlString = `http://localhost:${config.web.port}`;
      return {
        success: true,
        url: this.publicUrlString,
        tunnel: false
      };
    }

    console.log('[TUNNEL] Creating cloudflare tunnel...');

    try {
      this.tunnelConnectionInstance = await localtunnel({
        port: config.web.port,
        subdomain: 'tesla-radix-' + Math.random().toString(36).substr(2, 9)
      });

      this.publicUrlString = this.tunnelConnectionInstance.url;
      this.tunnelActiveFlag = true;

      console.log('[TUNNEL] ✓ Tunnel created successfully');
      console.log(`[TUNNEL] Public URL: ${this.publicUrlString}`);

      // Handle tunnel close
      this.tunnelConnectionInstance.on('close', () => {
        console.log('[TUNNEL] Tunnel closed, attempting reconnection...');
        this.handleTunnelReconnectionProtocol();
      });

      // Handle tunnel error
      this.tunnelConnectionInstance.on('error', (error) => {
        console.error('[TUNNEL] Error:', error.message);
        this.handleTunnelReconnectionProtocol();
      });

      return {
        success: true,
        url: this.publicUrlString,
        tunnel: true
      };

    } catch (error) {
      console.error('[TUNNEL] Failed to create tunnel:', error);
      this.publicUrlString = `http://localhost:${config.web.port}`;
      
      return {
        success: false,
        url: this.publicUrlString,
        tunnel: false,
        error: error.message
      };
    }
  }

  /**
   * Handle tunnel reconnection
   */
  async handleTunnelReconnectionProtocol() {
    if (this.reconnectionAttemptsCounter >= this.maximumReconnectionAttempts) {
      console.error('[TUNNEL] Max reconnection attempts reached');
      this.tunnelActiveFlag = false;
      return;
    }

    this.reconnectionAttemptsCounter++;
    console.log(`[TUNNEL] Reconnection attempt ${this.reconnectionAttemptsCounter}/${this.maximumReconnectionAttempts}`);

    setTimeout(async () => {
      try {
        await this.initializeTunnelSystemFramework();
        this.reconnectionAttemptsCounter = 0;
      } catch (error) {
        console.error('[TUNNEL] Reconnection failed:', error);
      }
    }, 5000);
  }

  /**
   * Get public URL
   */
  retrievePublicAccessUrl() {
    return this.publicUrlString || `http://localhost:${config.web.port}`;
  }

  /**
   * Check if tunnel is active
   */
  verifyTunnelActiveStatus() {
    return this.tunnelActiveFlag;
  }

  /**
   * Close tunnel
   */
  async terminateTunnelConnectionSafely() {
    if (this.tunnelConnectionInstance) {
      this.tunnelConnectionInstance.close();
      this.tunnelActiveFlag = false;
      console.log('[TUNNEL] ✓ Tunnel closed');
    }
  }

  // Compatibility methods
  async initialize() {
    return await this.initializeTunnelSystemFramework();
  }

  getUrl() {
    return this.retrievePublicAccessUrl();
  }

  isActive() {
    return this.verifyTunnelActiveStatus();
  }

  async close() {
    return await this.terminateTunnelConnectionSafely();
  }
}

export default new AutomaticTunnelManagementSystemOrchestrator();