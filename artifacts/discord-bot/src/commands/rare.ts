import { Message } from 'discord.js';
import englishWords from 'an-array-of-english-words';

const WORD_SET = new Set(englishWords.filter((w) => w.length >= 3));

type RareKind = 'word' | '4L' | '4C' | '3L' | '3C';

function classify(username: string): RareKind | null {
  const name = username.toLowerCase();

  // Strip common decorations (underscores, dots) some users pad names with,
  // but only for the length-based checks below — word matching uses the raw name.
  const isAllLetters = /^[a-z]+$/.test(name);
  const isAllAlnum = /^[a-z0-9]+$/.test(name);

  if (name.length >= 3 && WORD_SET.has(name)) return 'word';
  if (name.length === 4 && isAllLetters) return '4L';
  if (name.length === 4 && isAllAlnum) return '4C';
  if (name.length === 3 && isAllLetters) return '3L';
  if (name.length === 3 && isAllAlnum) return '3C';

  return null;
}

export async function cmdRare(message: Message): Promise<void> {
  const guild = message.guild!;
  const channel = message.channel;
  if (!channel.isSendable()) return;

  await message.reply('Scanning member usernames for rare names, this may take a moment...');

  const members = await guild.members.fetch();

  const matches: { tag: string; id: string; username: string; kind: RareKind }[] = [];

  for (const member of members.values()) {
    if (member.user.bot) continue;
    const kind = classify(member.user.username);
    if (kind) {
      matches.push({
        tag: member.user.tag,
        id: member.id,
        username: member.user.username,
        kind,
      });
    }
  }

  if (matches.length === 0) {
    await channel.send('No rare usernames found in this server.');
    return;
  }

  matches.sort((a, b) => a.kind.localeCompare(b.kind) || a.username.localeCompare(b.username));

  const lines = matches.map((m) => `[${m.kind}] ${m.username} — <@${m.id}> (${m.id})`);

  const header = `**Rare usernames found (${matches.length}):**\n`;
  let chunk = header;

  for (const line of lines) {
    if (chunk.length + line.length + 1 > 1900) {
      await channel.send(chunk);
      chunk = '';
    }
    chunk += line + '\n';
  }

  if (chunk.trim().length > 0) {
    await channel.send(chunk);
  }
}
