import { Message } from 'discord.js';

export async function cmdServerList(message: Message): Promise<void> {
  const client = message.client;
  const channel = message.channel;
  if (!channel.isSendable()) return;

  const guilds = [...client.guilds.cache.values()];

  if (guilds.length === 0) {
    await message.reply('The bot is not in any server.');
    return;
  }

  const lines = guilds.map((guild, i) => {
    const owner = guild.members.cache.get(guild.ownerId);
    return [
      `${i + 1}. ${guild.name}`,
      `   ID:       ${guild.id}`,
      `   Members:  ${guild.memberCount}`,
      `   Owner:    ${owner ? owner.user.tag : guild.ownerId}`,
      `   Created:  ${guild.createdAt.toUTCString()}`,
    ].join('\n');
  });

  const header = `**Servers (${guilds.length}):**\n`;
  let chunk = header;

  for (const line of lines) {
    if (chunk.length + line.length + 2 > 1900) {
      await channel.send(`\`\`\`\n${chunk}\n\`\`\``);
      chunk = '';
    }
    chunk += line + '\n\n';
  }

  if (chunk.trim().length > 0) {
    await channel.send(`\`\`\`\n${chunk}\n\`\`\``);
  }
}
