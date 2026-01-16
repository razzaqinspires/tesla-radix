/**
 * EXAMPLE PLUGIN - Auto Welcome
 * Type: Event Listener Plugin
 * Automatically welcomes new group members
 */

export default {
  name: 'Auto Welcome',
  type: 'listener',
  events: 'group.participant',
  description: 'Automatically welcome new members to groups',

  async execute(context) {
    const { radix, sock, workers, update } = context;

    // Only handle "add" events (new members joining)
    if (update.action !== 'add') return;

    const groupJid = update.id;
    const participants = update.participants;

    try {
      // Get group metadata
      const groupMetadata = await radix.getGroupMetadata(groupJid);
      
      for (const participant of participants) {
        // Get participant profile picture
        let profilePicUrl = null;
        try {
          profilePicUrl = await radix.getProfilePicture(participant);
        } catch (e) {
          // Use default if not available
        }

        // Generate welcome card using visual worker
        const welcomeCard = await workers.execute('visual', 'generate-welcome', {
          username: participant.split('@')[0],
          groupName: groupMetadata.subject,
          memberCount: groupMetadata.participants.length,
          profilePicUrl
        });

        // Send welcome message with card
        await sock.sendMessage(groupJid, {
          image: welcomeCard,
          caption: `👋 *Welcome to ${groupMetadata.subject}!*\n\n` +
                   `@${participant.split('@')[0]}\n\n` +
                   `You are member #${groupMetadata.participants.length}\n` +
                   `Please read the group rules and enjoy your stay! 🎉`,
          mentions: [participant]
        });

        console.log(`[WELCOME] Welcomed ${participant} to ${groupMetadata.subject}`);
      }
    } catch (error) {
      console.error('[WELCOME] Error:', error);
    }
  }
};