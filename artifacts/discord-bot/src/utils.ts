import { Message } from 'discord.js';

/**
 * Sends a reply, then deletes both the bot's reply and the original command
 * message shortly after — used to keep channels clean after moderation
 * actions (ban, kick, mute, warn, role, etc).
 */
export async function replyAndClean(
  message: Message,
  content: string,
  delayMs = 500
): Promise<void> {
  const reply = await message.reply(content);
  setTimeout(() => {
    reply.delete().catch(() => null);
    message.delete().catch(() => null);
  }, delayMs);
}
