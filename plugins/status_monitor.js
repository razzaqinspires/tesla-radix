/**
 * EXAMPLE PLUGIN - System Status Monitor
 * Type: Background Task Plugin
 * Autonomously monitors system health and sends alerts
 */

export default {
  name: 'System Status Monitor',
  type: 'task',
  description: 'Monitors system health and sends periodic status reports',
  interval: 300000, // 5 minutes
  enabled: true,
  runOnStart: false,

  async execute(context) {
    const { radix, sock, db, workers, config } = context;

    try {
      // Get system stats
      const memoryUsage = process.memoryUsage();
      const uptime = process.uptime();

      // Get worker stats
      const workerStats = workers.getAllStats();

      // FIXED: Use getStats() instead of stats()
      const dbStats = await db.getStats();

      // Check if memory usage is critical (over 500MB)
      const memoryMB = memoryUsage.heapUsed / 1024 / 1024;
      
      if (memoryMB > 500) {
        console.warn('[STATUS_MONITOR] ⚠️ High memory usage detected:', memoryMB.toFixed(2), 'MB');

        // Send alert to owner
        await sock.sendMessage(config.OWNER_JID, {
          text: `⚠️ *System Alert*\n\n` +
                `High memory usage detected!\n` +
                `Memory: ${memoryMB.toFixed(2)} MB\n` +
                `Uptime: ${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m\n` +
                `Database Keys: ${dbStats.totalKeys}` // FIXED: property name
        });
      }

      // Log status
      console.log('[STATUS_MONITOR] ✓ System healthy');
      console.log(`  Memory: ${memoryMB.toFixed(2)} MB`);
      console.log(`  Uptime: ${Math.floor(uptime / 60)} minutes`);
      console.log(`  Database Keys: ${dbStats.totalKeys}`); // FIXED: property name
      
    } catch (error) {
      console.error('[STATUS_MONITOR] Error:', error);
    }
  }
};