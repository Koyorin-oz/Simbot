const { PermissionFlagsBits } = require("discord.js");

/**
 * Extra user IDs allowed to manage AI prompts / pause (in addition to Discord Administrators).
 * Set `IA_OWNER_USER_IDS` in `.env` (comma-separated). Empty = admins only.
 */
function getIaOwnerUserIds() {
  const raw = String(process.env.IA_OWNER_USER_IDS || "").trim();
  if (!raw) return new Set();
  return new Set(raw.split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean));
}

/**
 * @param {import("discord.js").ChatInputCommandInteraction} interaction
 */
function canManageIaCommands(interaction) {
  const uid = interaction.user?.id;
  if (!uid) return false;
  if (getIaOwnerUserIds().has(uid)) return true;
  return Boolean(interaction.memberPermissions?.has(PermissionFlagsBits.Administrator));
}

/**
 * @param {import("discord.js").GuildMember|null} member
 * @param {string} userId
 */
function canManageIaMessage(member, userId) {
  if (!userId) return false;
  if (getIaOwnerUserIds().has(userId)) return true;
  return Boolean(member?.permissions?.has(PermissionFlagsBits.Administrator));
}

module.exports = {
  getIaOwnerUserIds,
  canManageIaCommands,
  canManageIaMessage
};
