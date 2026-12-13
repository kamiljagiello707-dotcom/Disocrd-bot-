const { SlashCommandBuilder } = require('discord.js');
const { embed, EPHEMERAL } = require('../utils/embeds');
const { isAdmin, isStaff } = require('../utils/permissions');

const SECTIONS = {
  client: [
    ['💱', '/wymiana start', 'nowa wymiana'],
    ['📋', '/wymiana lista', 'Twoje wymiany'],
    ['👤', '/profil', 'ranga i statystyki'],
    ['📝', '/dane moje | edytuj | usun', 'dane do wypłaty (szyfrowane)'],
    ['🌟', '/opinia wystaw', 'wystaw opinię'],
    ['🎅', '/zadanie postep', 'postęp w zadaniach'],
    ['🏆', '/ranking', 'rankingi: klienci, poziomy, polowanie, zaproszenia'],
    ['⭐', '/poziom', 'poziom za aktywność'],
    ['📩', '/zaproszenia sprawdz', 'Twoje zaproszenia'],
    ['🚫', '/oszust zglos', 'zgłoś oszusta (z dowodami)'],
    ['🚨', '/blacklista sprawdz', 'sprawdź osobę przed wymianą'],
    ['ℹ️', '/serwer ︲ /statystyki', 'informacje o serwerze'],
  ],
  staff: [
    ['📋', '/wymiana lista ︲ info', 'otwarte wymiany'],
    ['🎫', '/ticket dodaj | usun | przejmij | zamknij', 'na kanale ticketu'],
    ['🤝', '/middleman lista ︲ info', 'zgłoszenia middleman'],
    ['✅', '/legitcheck lista', 'legit checki'],
    ['📝', '/dane podglad', 'dane klienta (logowane)'],
    ['🚨', '/blacklista lista ︲ historia', 'blacklista'],
    ['🚫', '/oszust lista', 'zgłoszenia oszustów'],
  ],
  admin: [
    ['❄️', '/setup', 'automatyczna instalacja kanałów i ról'],
    ['⚙️', '/admin panel', 'panel administracyjny i ustawienia'],
    ['💠', '/platforma ︲ /metoda', 'platformy i metody płatności'],
    ['💱', '/kurs ︲ /prowizja', 'kursy, prowizje, limity'],
    ['🗓️', '/happyhour', 'Happy Hour'],
    ['🎁', '/znizka', 'kody rabatowe'],
    ['🎉', '/event ︲ /zadanie ︲ /polowanie', 'eventy, zadania, polowanie'],
    ['💰', '/wyplata', 'wypłaty nagród'],
    ['📌', '/panel', 'wyślij panel ponownie'],
    ['📊', '/raport', 'podsumowanie dnia'],
  ],
};

const fmt = (list) => list.map(([e, cmd, desc]) => `> ${e} ︲ \`${cmd}\` – ${desc}`);

module.exports = {
  data: new SlashCommandBuilder().setName('pomoc').setDescription('❓ Lista komend'),
  async execute(interaction, { cfg }) {
    const blocks = [['> **👤 Dla klientów**', ...fmt(SECTIONS.client)]];
    if (isStaff(interaction.member, cfg)) blocks.push(['> **🛟 Dla obsługi**', ...fmt(SECTIONS.staff)]);
    if (isAdmin(interaction.member, cfg)) blocks.push(['> **👑 Dla administracji**', ...fmt(SECTIONS.admin)]);
    return interaction.reply({ embeds: [embed(cfg, { emoji: '❓', section: 'KOMENDY', blocks })], flags: EPHEMERAL });
  },
};
