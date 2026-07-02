// In-memory per-guild toggle for the invite-link auto-moderation feature.
// Resets on bot restart — a guild that wants it on must run `+modon` again.
const enabledGuilds = new Set<string>();

export function setInviteModeration(guildId: string, enabled: boolean): void {
  if (enabled) {
    enabledGuilds.add(guildId);
  } else {
    enabledGuilds.delete(guildId);
  }
}

export function isInviteModerationEnabled(guildId: string): boolean {
  return enabledGuilds.has(guildId);
}

// Matches discord.gg/xxx, discord.com/invite/xxx, discordapp.com/invite/xxx
export const DISCORD_INVITE_REGEX =
  /(?:https?:\/\/)?(?:www\.)?(?:discord\.(?:gg|io|me|li)|discord(?:app)?\.com\/invite)\/[a-zA-Z0-9-]+/i;
