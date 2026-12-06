// 💰 Cennik
//  • /cennik panel – panel z menu kategorii (odświeża się sam po każdej zmianie)
//  • /cennik kategoria-dodaj | kategoria-usun | dodaj | edytuj | usun – zarządzanie (admin)
//  • wybór kategorii → cennik kategorii (widoczny tylko dla Ciebie)
//  • wybór usługi → formularz ticketu zamówienia z wpisaną usługą

const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { UserError } = require('../../utils/errors');
const { files: iconFiles } = require('../../utils/emojis');
const f = require('../../utils/format');
const service = require('./service');

const MAX_CATEGORIES = 25;
const MAX_ITEMS = 25;

const command = {
  data: new SlashCommandBuilder()
    .setName('cennik')
    .setDescription('Cennik usług')
    .setDMPermission(false)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => s.setName('panel').setDescription('Wysyła panel cennika na ten kanał'))
    .addSubcommand((s) =>
      s
        .setName('kategoria-dodaj')
        .setDescription('Dodaje kategorię cennika')
        .addStringOption((o) => o.setName('nazwa').setDescription('np. Boty Discord').setRequired(true).setMaxLength(60))
        .addStringOption((o) => o.setName('opis').setDescription('Krótki opis kategorii').setMaxLength(100))
        .addStringOption((o) =>
          o.setName('ikona').setDescription('Ikonka z assets/emojis lub emotka').setAutocomplete(true).setMaxLength(80),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('kategoria-usun')
        .setDescription('Usuwa kategorię cennika (razem z pozycjami)')
        .addStringOption((o) => o.setName('kategoria').setDescription('Kategoria').setRequired(true).setAutocomplete(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaje pozycję do cennika')
        .addStringOption((o) => o.setName('kategoria').setDescription('Kategoria').setRequired(true).setAutocomplete(true))
        .addStringOption((o) => o.setName('nazwa').setDescription('np. Bot ticketowy').setRequired(true).setMaxLength(60))
        .addStringOption((o) => o.setName('cena').setDescription('np. od 50 zł').setRequired(true).setMaxLength(40))
        .addStringOption((o) => o.setName('opis').setDescription('Krótki opis usługi').setMaxLength(150)),
    )
    .addSubcommand((s) =>
      s
        .setName('edytuj')
        .setDescription('Zmienia pozycję cennika')
        .addStringOption((o) => o.setName('kategoria').setDescription('Kategoria').setRequired(true).setAutocomplete(true))
        .addStringOption((o) => o.setName('pozycja').setDescription('Pozycja').setRequired(true).setAutocomplete(true))
        .addStringOption((o) => o.setName('nazwa').setDescription('Nowa nazwa').setMaxLength(60))
        .addStringOption((o) => o.setName('cena').setDescription('Nowa cena').setMaxLength(40))
        .addStringOption((o) => o.setName('opis').setDescription('Nowy opis ("-" usuwa opis)').setMaxLength(150)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuwa pozycję z cennika')
        .addStringOption((o) => o.setName('kategoria').setDescription('Kategoria').setRequired(true).setAutocomplete(true))
        .addStringOption((o) => o.setName('pozycja').setDescription('Pozycja').setRequired(true).setAutocomplete(true)),
    ),

  async autocomplete(interaction) {
    const focused = interaction.options.getFocused(true);
    const query = String(focused.value).toLowerCase();
    let choices = [];

    if (focused.name === 'ikona') {
      choices = [...iconFiles.keys()].filter((n) => n.includes(query)).map((n) => ({ name: n, value: n }));
    } else if (focused.name === 'kategoria') {
      choices = service.getCategories().map((c) => ({ name: c.name, value: c.id }));
    } else if (focused.name === 'pozycja') {
      const category = service.findCategory(interaction.options.getString('kategoria'));
      choices = (category?.items ?? []).map((i) => ({ name: `${i.name} – ${i.price}`.slice(0, 100), value: i.id }));
    }
    if (focused.name !== 'ikona') choices = choices.filter((c) => c.name.toLowerCase().includes(query));
    await interaction.respond(choices.slice(0, 25));
  },

  async execute(interaction, ctx) {
    const sub = interaction.options.getSubcommand();
    const reply = (lines) => ctx.ui.reply(interaction, { ephemeral: true, blocks: [lines] });

    if (sub === 'panel') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const message = await ctx.ui.send(interaction.channel, service.renderPanel());
      service.addPanel(message);
      return reply([f.line('tak', 'Panel cennika został wysłany – będzie się odświeżał po każdej zmianie.')]);
    }

    const categories = service.getCategories();

    if (sub === 'kategoria-dodaj') {
      if (categories.length >= MAX_CATEGORIES) throw new UserError(`Maksymalnie ${MAX_CATEGORIES} kategorii.`);
      const name = interaction.options.getString('nazwa').trim();
      if (service.findCategory(name)) throw new UserError('Kategoria o tej nazwie już istnieje.');
      const category = {
        id: service.newId(),
        name,
        icon: interaction.options.getString('ikona')?.trim() || 'cena',
        description: interaction.options.getString('opis')?.trim() || '',
        items: [],
      };
      service.saveCategories([...categories, category]);
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await service.refreshPanels(interaction.client);
      return reply([f.title('plus', 'Dodano kategorię'), f.field('folder', 'Nazwa', name)]);
    }

    const category = service.findCategory(interaction.options.getString('kategoria'));
    if (!category) throw new UserError('Nie znaleziono takiej kategorii.');

    let lines;
    if (sub === 'kategoria-usun') {
      service.saveCategories(categories.filter((c) => c.id !== category.id));
      lines = [f.title('zakaz', 'Usunięto kategorię'), f.field('folder', 'Nazwa', category.name)];
    } else if (sub === 'dodaj') {
      if (category.items.length >= MAX_ITEMS) throw new UserError(`Kategoria może mieć maksymalnie ${MAX_ITEMS} pozycji.`);
      const item = {
        id: service.newId(),
        name: interaction.options.getString('nazwa').trim(),
        price: interaction.options.getString('cena').trim(),
        description: interaction.options.getString('opis')?.trim() || '',
      };
      if (service.findItem(category, item.name)) throw new UserError('Ta pozycja już jest w tej kategorii.');
      category.items.push(item);
      lines = [
        f.title('plus', 'Dodano pozycję'),
        f.field('folder', 'Kategoria', category.name),
        f.field('paczka', 'Usługa', item.name),
        f.field('pieniadze', 'Cena', item.price),
      ];
    } else {
      const item = service.findItem(category, interaction.options.getString('pozycja'));
      if (!item) throw new UserError('Nie znaleziono takiej pozycji.');
      if (sub === 'usun') {
        category.items = category.items.filter((i) => i.id !== item.id);
        lines = [f.title('zakaz', 'Usunięto pozycję'), f.field('paczka', 'Usługa', item.name)];
      } else {
        const name = interaction.options.getString('nazwa')?.trim();
        const price = interaction.options.getString('cena')?.trim();
        const description = interaction.options.getString('opis')?.trim();
        if (!name && !price && description == null) throw new UserError('Podaj, co chcesz zmienić (nazwa, cena lub opis).');
        if (name) item.name = name;
        if (price) item.price = price;
        if (description != null) item.description = description === '-' ? '' : description;
        lines = [
          f.title('olowek', 'Zmieniono pozycję'),
          f.field('paczka', 'Usługa', item.name),
          f.field('pieniadze', 'Cena', item.price),
        ];
      }
    }

    if (sub !== 'kategoria-usun') {
      service.saveCategories(categories.map((c) => (c.id === category.id ? category : c)));
    }
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await service.refreshPanels(interaction.client);
    return reply(lines);
  },
};

module.exports = {
  name: service.META.name,
  displayName: service.META.displayName,
  commands: [command],

  selectMenus: [
    // Panel → cennik wybranej kategorii (tylko dla klikającego)
    {
      id: 'category',
      async execute(interaction, ctx) {
        const view = service.renderCategory(interaction.values[0]);
        if (!view) throw new UserError('Ta kategoria cennika już nie istnieje.');
        await ctx.ui.update(interaction, service.renderPanel()); // reset wyboru w menu panelu
        await ctx.ui.followUp(interaction, { ...view, ephemeral: true });
      },
    },

    // Cennik kategorii → zamówienie wybranej usługi (formularz ticketu)
    {
      id: 'order',
      async execute(interaction, ctx, [categoryId]) {
        const found = service.getItemByRef(`${categoryId}.${interaction.values[0]}`);
        if (!found) throw new UserError('Ta usługa nie jest już dostępna w cenniku.');
        const tickets = require('../tickets/service');
        const ref = `${found.category.id}.${found.item.id}`;
        await tickets.showOpenModal(interaction, ctx.settings.orderCategory, {
          preset: service.orderPreset(ref),
          args: ['cennik', ref],
        });
      },
    },
  ],
};
