import {
  SlashCommandBuilder,
  MessageFlags,
  ChannelType,
  PermissionFlagsBits,
} from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';
import { replyUserError, ErrorTypes } from '../../utils/errorHandler.js';

export default {
  data: new SlashCommandBuilder()
    .setName('announce')
    .setDescription('Send an announcement embed and ping @everyone')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((option) =>
      option
        .setName('channel')
        .setDescription('The text or announcement channel to send the message in')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('message')
        .setDescription('Announcement text (use \\n for new lines)')
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('title')
        .setDescription('Optional title for the announcement embed')
        .setRequired(false)
    )
    .addRoleOption((option) =>
      option
        .setName('role')
        .setDescription('Optional extra role to ping alongside @everyone')
        .setRequired(false)
    ),

  async execute(interaction, config, client) {
    const channel = interaction.options.getChannel('channel', true);
    const rawMessage = interaction.options.getString('message', true);
    const title =
      interaction.options.getString('title') ||
      config?.announcements?.defaultTitle ||
      'Announcement';
    const extraRole = interaction.options.getRole('role');

    const formattedMessage = rawMessage.replace(/\\n/g, '\n');

    const mentions = ['@everyone'];
    if (extraRole) {
      mentions.push(`<@&${extraRole.id}>`);
    }
    const mentionContent = mentions.join(' ');

    const embed = createEmbed({
      title,
      description: formattedMessage,
      color: config?.colors?.primary,
      thumbnail:
        config?.announcements?.defaultThumbnail ||
        config?.embeds?.thumbnail ||
        interaction.guild?.iconURL({ size: 256 }),
      footer: config?.embeds?.footer?.text
        ? {
            text: config.embeds.footer.text,
            iconURL: config.embeds.footer.icon,
          }
        : undefined,
    });

    try {
      await channel.send({
        content: mentionContent,
        embeds: [embed],
        allowedMentions: {
          parse: ['everyone'],
          roles: extraRole ? [extraRole.id] : [],
        },
      });

      return await interaction.reply({
        content: `Announcement sent to ${channel}.`,
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      return await replyUserError(interaction, {
        type: ErrorTypes.PERMISSION,
        message: 'Could not send the announcement. Make sure I have permission to post and mention in that channel.',
        error,
      });
    }
  },
};
