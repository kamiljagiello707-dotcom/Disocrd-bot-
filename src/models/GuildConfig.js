const { Schema, model } = require('mongoose');

const platformSchema = new Schema(
  {
    key: { type: String, required: true, match: /^[a-z0-9_-]{1,20}$/ },
    name: { type: String, required: true, maxlength: 40 },
    emoji: { type: String, default: '💠', maxlength: 64 },
    currency: { type: String, default: 'PLN', maxlength: 10 },
    enabled: { type: Boolean, default: true },
  },
  { _id: false },
);

const methodSchema = new Schema(
  {
    key: { type: String, required: true, match: /^[a-z0-9_-]{1,20}$/ },
    name: { type: String, required: true, maxlength: 40 },
    emoji: { type: String, default: '💳', maxlength: 64 },
    enabled: { type: Boolean, default: true },
  },
  { _id: false },
);

const rankSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 40 },
    emoji: { type: String, default: '❄️' },
    minExchanges: { type: Number, default: 0, min: 0 },
    minVolume: { type: Number, default: 0, min: 0 }, // grosze
    roleId: { type: String, default: null },
  },
  { _id: false },
);

const panelRef = new Schema({ channelId: String, messageId: String }, { _id: false });

const guildConfigSchema = new Schema(
  {
    guildId: { type: String, required: true, unique: true },
    branding: {
      name: { type: String, default: 'EXCHANGE', maxlength: 32 },
      emoji: { type: String, default: '❄️' },
      color: { type: Number, default: 0x38bdf8, min: 0, max: 0xffffff },
      bannerUrl: { type: String, default: '' },
      footer: { type: String, default: 'Exchange Shop ︲ WinterCode × monkey', maxlength: 100 },
    },
    channels: { type: Map, of: String, default: {} },
    roles: { type: Map, of: String, default: {} },
    panels: { type: Map, of: panelRef, default: {} },
    platforms: { type: [platformSchema], default: [] },
    methods: { type: [methodSchema], default: [] },
    ranks: { type: [rankSchema], default: [] },
    settings: {
      maxOpenTickets: { type: Number, default: 1, min: 1, max: 10 },
      maxOpenExchanges: { type: Number, default: 2, min: 1, max: 10 },
      dailyReportTime: { type: String, default: '23:55', match: /^\d{2}:\d{2}$/ },
      lastDailyReport: { type: String, default: '' },
      reviewCooldownHours: { type: Number, default: 24, min: 0 },
      closeDelaySeconds: { type: Number, default: 5, min: 0, max: 120 },
      rulesText: { type: String, default: '', maxlength: 4000 },
      antiSpam: {
        enabled: { type: Boolean, default: true },
        maxMessages: { type: Number, default: 6 },
        intervalSeconds: { type: Number, default: 8 },
        maxMentions: { type: Number, default: 5 },
        timeoutMinutes: { type: Number, default: 5 },
      },
      levels: {
        enabled: { type: Boolean, default: true },
        xpMin: { type: Number, default: 8 },
        xpMax: { type: Number, default: 16 },
        cooldownSeconds: { type: Number, default: 45 },
      },
      welcomeEnabled: { type: Boolean, default: true },
      recruitmentPositions: { type: String, default: '' },
    },
    happyHour: {
      // codzienne okno (np. 18:00–20:00)
      scheduleEnabled: { type: Boolean, default: false },
      start: { type: String, default: '18:00' },
      end: { type: String, default: '20:00' },
      percent: { type: Number, default: 0, min: 0, max: 100 },
      platforms: { type: [String], default: [] }, // puste = wszystkie
      // jednorazowe (komenda /happyhour start)
      manualEndsAt: { type: Date, default: null },
      manualPercent: { type: Number, default: 0, min: 0, max: 100 },
      manualPlatforms: { type: [String], default: [] },
      suppressedUntil: { type: Date, default: null }, // /happyhour stop w trakcie okna harmonogramu
      // stan bieżący – z niego korzysta kalkulator; po końcu wraca standardowa prowizja
      active: { type: Boolean, default: false },
      activePercent: { type: Number, default: 0 },
      activePlatforms: { type: [String], default: [] },
      activeUntil: { type: Date, default: null },
      startedAt: { type: Date, default: null },
    },
    hunt: {
      active: { type: Boolean, default: false },
      intervalMinutes: { type: Number, default: 30, min: 1 },
      points: { type: Number, default: 10, min: 1 },
      endsAt: { type: Date, default: null },
      nextSpawnAt: { type: Date, default: null },
      spawn: {
        id: { type: String, default: null },
        animal: { type: String, default: null },
        points: { type: Number, default: 0 },
        expiresAt: { type: Date, default: null },
        caughtBy: { type: String, default: null },
        channelId: { type: String, default: null },
        messageId: { type: String, default: null },
      },
    },
    reactionPanel: {
      title: { type: String, default: 'ZAZNACZ REAKCJE' },
      description: { type: String, default: '' },
      options: { type: [{ emoji: String, label: String, _id: false }], default: [] },
    },
  },
  { timestamps: true, minimize: false },
);

module.exports = model('GuildConfig', guildConfigSchema);
