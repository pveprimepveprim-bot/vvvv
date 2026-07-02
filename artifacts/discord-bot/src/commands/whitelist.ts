import { Message } from 'discord.js';
import { toggleWhitelist } from '../whitelist.js';

export async function cmdWhitelist(message: Message, args: string[]): Promise<void> {
  const mention = message.mentions.users?.first();
  const rawId = mention ? mention.id : args[0];

  if (!rawId || !/^\d{17,20}$/.test(rawId)) {
    await message.reply('Usage: `+whitelist @user` or `+whitelist <user id>`');
    return;
  }

  const guildId = message.guild!.id;
  const nowWhitelisted = toggleWhitelist(guildId, rawId);

  const user = mention ?? (await message.client.users.fetch(rawId).catch(() => null));
  const label = user ? user.tag : rawId;

  if (nowWhitelisted) {
    await message.reply(`**${label}** can now use the bot's commands in this server.`);
  } else {
    await message.reply(`**${label}** has been removed from the whitelist.`);
  }
}
