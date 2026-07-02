import { Message } from 'discord.js';
import { setInviteModeration, isInviteModerationEnabled } from '../modstate.js';

export async function cmdModOn(message: Message): Promise<void> {
  const guildId = message.guild!.id;

  if (isInviteModerationEnabled(guildId)) {
    await message.reply('Invite-link moderation is already enabled.');
    return;
  }

  setInviteModeration(guildId, true);
  await message.reply(
    'Invite-link moderation enabled — messages containing Discord invite links will be deleted automatically.'
  );
}

export async function cmdModOff(message: Message): Promise<void> {
  const guildId = message.guild!.id;

  if (!isInviteModerationEnabled(guildId)) {
    await message.reply('Invite-link moderation is already disabled.');
    return;
  }

  setInviteModeration(guildId, false);
  await message.reply('Invite-link moderation disabled.');
}
