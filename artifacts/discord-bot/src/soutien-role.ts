import { Guild, GuildMember, Presence } from 'discord.js';

// Matches any text containing the server's link/vanity, in any common form:
// discord.gg/shygirls, discord.com/invite/shygirls, /shygirls, etc.
const LINK_PATTERN = /shygirls/i;

const ROLE_NAME = 'soutien';

async function getOrCreateSoutienRole(guild: Guild) {
  const existing = guild.roles.cache.find(
    (r) => r.name.toLowerCase() === ROLE_NAME
  );
  if (existing) return existing;

  try {
    const role = await guild.roles.create({
      name: ROLE_NAME,
      mentionable: false,
      hoist: false,
      reason: 'Auto-created: awarded to members who advertise the server link in their bio/status',
    });
    console.log(`[SOUTIEN] Created "${ROLE_NAME}" role in ${guild.name}`);
    return role;
  } catch (err) {
    console.error(`[SOUTIEN] Failed to create role in ${guild.name}:`, err);
    return null;
  }
}

function presenceHasLink(presence: Presence | null | undefined): boolean {
  if (!presence) return false;
  for (const activity of presence.activities) {
    const text = `${activity.name ?? ''} ${activity.state ?? ''} ${activity.details ?? ''}`;
    if (LINK_PATTERN.test(text)) return true;
  }
  return false;
}

export async function checkAndAssignSoutien(
  member: GuildMember,
  presence: Presence | null | undefined
): Promise<void> {
  if (member.user.bot) return;
  if (!presenceHasLink(presence)) return;
  if (member.roles.cache.some((r) => r.name.toLowerCase() === ROLE_NAME)) return;

  const role = await getOrCreateSoutienRole(member.guild);
  if (!role) return;

  try {
    await member.roles.add(role, 'Advertises the server link in their bio/status');
    console.log(`[SOUTIEN] Assigned "${role.name}" to ${member.user.tag} in ${member.guild.name}`);
  } catch (err) {
    console.error('[SOUTIEN] Failed to assign role:', err);
  }
}
