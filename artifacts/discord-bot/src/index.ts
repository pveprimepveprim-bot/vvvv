import {
  Client,
  GatewayIntentBits,
  Partials,
  Message,
  GuildMember,
  TextChannel,
  ButtonInteraction,
  Interaction,
  Presence,
} from 'discord.js';
import { handleCommand } from './handler.js';
import {
  createToken,
  getPendingCompletions,
  markProcessed,
  cleanup,
} from './verify-store.js';
import { checkAndAssignSoutien } from './soutien-role.js';
import { isInviteModerationEnabled, DISCORD_INVITE_REGEX } from './modstate.js';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
    // Required to read custom-status/activity text (the only bio-like text
    // exposed to bots — Discord does not expose the "About Me" field via the
    // bot API). Must also be enabled in the Developer Portal under
    // Bot > Privileged Gateway Intents > Presence Intent.
    GatewayIntentBits.GuildPresences,
  ],
  partials: [Partials.Channel, Partials.Message, Partials.GuildMember],
});

const PREFIX = '+';

// ── Ghost ping on join ────────────────────────────────────────────────────────

client.on('guildMemberAdd', async (member: GuildMember) => {
  // Ghost-ping the new member in every text channel they can actually see
  // (voice channels are skipped — a ghost ping there is pointless/invisible).
  const textChannels = member.guild.channels.cache.filter(
    (ch) =>
      ch.isTextBased() &&
      !ch.isVoiceBased() &&
      !ch.isThread() &&
      ch.viewable &&
      ch.permissionsFor(member)?.has('ViewChannel')
  ) as ReadonlyMap<string, TextChannel>;

  for (const channel of textChannels.values()) {
    try {
      const msg = await channel.send(`<@${member.id}>`);
      await msg.delete();
    } catch (err) {
      console.error(`[GHOST PING] Failed in #${channel.name}:`, err);
    }
  }

  // Catch members who already have the server link in their status when they join
  checkAndAssignSoutien(member, member.presence).catch((err) =>
    console.error('[SOUTIEN] Failed on join check:', err)
  );
});

// ── "soutien" role — auto-awarded when a member advertises the server link ────
// Fires whenever a member's presence changes (status, activity, custom status).

client.on('presenceUpdate', async (_oldPresence: Presence | null, newPresence: Presence) => {
  const member = newPresence.member;
  if (!member) return;
  await checkAndAssignSoutien(member, newPresence).catch((err) =>
    console.error('[SOUTIEN] Failed on presence update:', err)
  );
});

// ── Button interactions ───────────────────────────────────────────────────────

client.on('interactionCreate', async (interaction: Interaction) => {
  if (!interaction.isButton()) return;
  const btn = interaction as ButtonInteraction;

  if (btn.customId !== 'gestion_verify') return;
  if (!btn.guild) return;

  const token = createToken(btn.user.id, btn.guild.id);
  // APP_DOMAIN is used on Railway. Falls back to Replit's auto-set variable.
  const domain = process.env.APP_DOMAIN ?? process.env.REPLIT_DEV_DOMAIN;

  if (!domain) {
    await btn.reply({
      content: 'Verification is not configured correctly. Contact an admin.',
      ephemeral: true,
    });
    return;
  }

  const link = `https://${domain}/api/verify/${token}`;

  await btn.reply({
    content: `Your verification link (valid for 15 minutes — do not share it):\n${link}`,
    ephemeral: true,
  });
});

// ── Prefix commands ───────────────────────────────────────────────────────────

client.on('messageCreate', async (message: Message) => {
  if (message.author.bot) return;
  if (!message.guild) return;

  // ── Invite-link moderation (enabled via +modon) ──────────────────────────
  if (
    isInviteModerationEnabled(message.guild.id) &&
    !message.member?.permissions.has('Administrator') &&
    DISCORD_INVITE_REGEX.test(message.content)
  ) {
    try {
      await message.delete();
      if (message.channel.isSendable()) {
        const warning = await message.channel.send(
          `<@${message.author.id}> Discord invite links are not allowed here.`
        );
        setTimeout(() => warning.delete().catch(() => null), 5000);
      }
    } catch (err) {
      console.error('[MODON] Failed to delete invite link message:', err);
    }
    return;
  }

  if (!message.content.startsWith(PREFIX)) return;

  const raw = message.content.slice(PREFIX.length).trim();
  const args = raw.split(/\s+/);
  const command = args.shift()?.toLowerCase();

  if (!command) return;

  await handleCommand(message, command, args);
});

// ── Verification poller — assigns role after web form completion ──────────────

async function pollVerifications(): Promise<void> {
  const pending = getPendingCompletions();
  if (pending.length === 0) return;

  for (const entry of pending) {
    try {
      const guild = client.guilds.cache.get(entry.guildId);
      if (!guild) continue;

      const member = await guild.members.fetch(entry.userId).catch(() => null);
      if (!member) {
        markProcessed(entry.token);
        continue;
      }

      // Find a role named "verif" (case-insensitive)
      const role = guild.roles.cache.find(
        (r) => r.name.toLowerCase() === 'verif'
      );

      if (!role) {
        console.error(`[VERIFY] No "verif" role found in guild ${guild.name}`);
        markProcessed(entry.token);
        continue;
      }

      await member.roles.add(role, 'Completed web verification');

      // Notify the member
      await member.send(
        `You have been verified in **${guild.name}** and given the **${role.name}** role.`
      ).catch(() => null);

      markProcessed(entry.token);
      console.log(`[VERIFY] Assigned "${role.name}" to ${member.user.tag} in ${guild.name}`);
    } catch (err) {
      console.error('[VERIFY POLLER] Error processing entry:', err);
    }
  }
}

// ── Startup ───────────────────────────────────────────────────────────────────

async function sweepSoutienRole(): Promise<void> {
  for (const guild of client.guilds.cache.values()) {
    try {
      const members = await guild.members.fetch();
      for (const member of members.values()) {
        await checkAndAssignSoutien(member, member.presence);
      }
    } catch (err) {
      console.error(`[SOUTIEN] Sweep failed for ${guild.name}:`, err);
    }
  }
}

client.once('ready', () => {
  console.log(`[BOT] Online — logged in as ${client.user?.tag}`);
  console.log(`[BOT] Serving ${client.guilds.cache.size} guild(s)`);

  // Poll for completed verifications every 5 seconds
  setInterval(() => pollVerifications().catch(console.error), 5000);

  // Clean up stale tokens hourly
  setInterval(() => cleanup(), 60 * 60 * 1000);

  // Catch members whose bio/status link went unnoticed (e.g. set before the
  // bot started, or presence events missed) — sweep every 10 minutes.
  setInterval(() => sweepSoutienRole().catch(console.error), 10 * 60 * 1000);
  sweepSoutienRole().catch(console.error);
});

client.on('error', (err) => {
  console.error('[CLIENT ERROR]', err);
});

process.on('unhandledRejection', (err) => {
  console.error('[UNHANDLED REJECTION]', err);
});

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('[BOT] DISCORD_TOKEN is not set. Exiting.');
  process.exit(1);
}

client.login(token);
