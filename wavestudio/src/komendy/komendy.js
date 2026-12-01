// 🌊 WaveStudio ︲ komendy slash + rejestracja na serwerze
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ╭──────────────────────────────────────────────╮
// │                   KOMENDY                     │
// ╰──────────────────────────────────────────────╯
const commands = [
  new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła wybrany panel')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) =>
      o
        .setName('typ')
        .setDescription('Który panel?')
        .setRequired(true)
        .addChoices(...Object.entries(PANELS).map(([value, p]) => ({ name: p.name, value }))),
    ),
  new SlashCommandBuilder()
    .setName('zakup')
    .setDescription('Zakupy klientów (dla sprzedawców)')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj zakup klienta')
        .addUserOption((o) => o.setName('klient').setDescription('Kto kupił').setRequired(true))
        .addNumberOption((o) => o.setName('kwota').setDescription('Kwota w zł, np. 49.99').setRequired(true).setMinValue(0.01))
        .addStringOption((o) => o.setName('opis').setDescription('Co kupił, np. Bot Discord – tickety').setMaxLength(100)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń zakup (pomyłka)')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer zakupu, np. 12').setRequired(true).setMinValue(1)),
    ),
  new SlashCommandBuilder()
    .setName('kadra')
    .setDescription('Zarządzanie kadrą (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj twórcę do kadry')
        .addUserOption((o) => o.setName('osoba').setDescription('Kogo dodać').setRequired(true))
        .addStringOption((o) => o.setName('stanowisko').setDescription('np. Montażysta, Grafik, Developer').setRequired(true).setMaxLength(60))
        .addStringOption((o) => o.setName('od').setDescription('W zespole od (dd.mm.rrrr) – puste = dzisiaj').setMaxLength(10)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń twórcę z kadry')
        .addUserOption((o) => o.setName('osoba').setDescription('Kogo usunąć').setRequired(true)),
    ),
  new SlashCommandBuilder()
    .setName('emotki')
    .setDescription('Emotki (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) =>
      s
        .setName('wgraj')
        .setDescription('Wgraj emotki z pliku ZIP (folder emotek) albo pojedynczy obrazek')
        .addAttachmentOption((o) => o.setName('plik').setDescription('ZIP z emotkami albo obrazek (png/gif/jpg/webp)').setRequired(true))
        .addStringOption((o) =>
          o
            .setName('gdzie')
            .setDescription('Na serwer (limit miejsc) czy do bota (do 2000, tylko dla bota)')
            .addChoices({ name: 'Na serwer', value: 'serwer' }, { name: 'Do bota (emotki aplikacji)', value: 'bot' }),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('generuj')
        .setDescription('Generator: znajdź ikonę i zrób emotkę w stylu bota')
        .addStringOption((o) => o.setName('fraza').setDescription('Czego szukasz? np. koszyk, kasa, serce, rakieta').setRequired(true).setMaxLength(60))
        .addStringOption((o) => o.setName('kolor').setDescription('Kolor emotki (domyślnie biały)').addChoices({ name: 'Biały', value: 'bialy' }, { name: 'Fioletowy', value: 'fiolet' }, { name: 'Niebieski', value: 'niebieski' }, { name: 'Czerwony', value: 'czerwony' }, { name: 'Zielony', value: 'zielony' }, { name: 'Złoty', value: 'zloty' }, { name: 'Pomarańczowy', value: 'pomaranczowy' }, { name: 'Różowy', value: 'rozowy' }, { name: 'Srebrny', value: 'srebrny' }))
        .addStringOption((o) => o.setName('hex').setDescription('Albo własny kolor, np. #3B82F6').setMaxLength(7)),
    )
    .addSubcommand((s) =>
      s
        .setName('przemaluj')
        .setDescription('Generator: przemaluj swój obrazek na styl emotek bota')
        .addAttachmentOption((o) => o.setName('plik').setDescription('PNG / JPG / WEBP – najlepiej ikonka na przezroczystym tle').setRequired(true))
        .addStringOption((o) => o.setName('kolor').setDescription('Kolor emotki (domyślnie biały)').addChoices({ name: 'Biały', value: 'bialy' }, { name: 'Fioletowy', value: 'fiolet' }, { name: 'Niebieski', value: 'niebieski' }, { name: 'Czerwony', value: 'czerwony' }, { name: 'Zielony', value: 'zielony' }, { name: 'Złoty', value: 'zloty' }, { name: 'Pomarańczowy', value: 'pomaranczowy' }, { name: 'Różowy', value: 'rozowy' }, { name: 'Srebrny', value: 'srebrny' }))
        .addStringOption((o) => o.setName('hex').setDescription('Albo własny kolor, np. #3B82F6').setMaxLength(7))
        .addStringOption((o) => o.setName('nazwa').setDescription('Nazwa emotki').setMaxLength(32)),
    )
    .addSubcommand((s) =>
      s
        .setName('zestaw')
        .setDescription('Generator: cały zestaw emotek do bota (ZIP) w wybranym kolorze')
        .addStringOption((o) => o.setName('kolor').setDescription('Kolor zestawu (domyślnie biały)').addChoices({ name: 'Biały', value: 'bialy' }, { name: 'Fioletowy', value: 'fiolet' }, { name: 'Niebieski', value: 'niebieski' }, { name: 'Czerwony', value: 'czerwony' }, { name: 'Zielony', value: 'zielony' }, { name: 'Złoty', value: 'zloty' }, { name: 'Pomarańczowy', value: 'pomaranczowy' }, { name: 'Różowy', value: 'rozowy' }, { name: 'Srebrny', value: 'srebrny' }))
        .addStringOption((o) => o.setName('hex').setDescription('Albo własny kolor, np. #E11D2E').setMaxLength(7))
        .addStringOption((o) => o.setName('prefiks').setDescription('Przedrostek nazw, np. vs_').setMaxLength(8)),
    ),
  new SlashCommandBuilder()
    .setName('konkurs')
    .setDescription('Utwórz konkurs (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder()
    .setName('wystaw_bl')
    .setDescription('Wystaw blacklistę (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder()
    .setName('sprawdz_bl')
    .setDescription('Sprawdź, czy ktoś jest na blackliście')
    .addUserOption((o) => o.setName('osoba').setDescription('Kogo sprawdzić').setRequired(true)),
  new SlashCommandBuilder()
    .setName('opinia')
    .setDescription('Opinie (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń opinię (np. spam)')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer opinii ze stopki, np. 12').setRequired(true).setMinValue(1)),
    ),
  new SlashCommandBuilder()
    .setName('portfolio')
    .setDescription('Portfolio – prace zespołu')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj pracę do portfolio (tytuł, usługa, opis, zdjęcia)')
        .addUserOption((o) => o.setName('tworca').setDescription('Czyja praca? (puste = Twoja)')),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń pracę z portfolio')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer pracy ze stopki posta, np. 3').setRequired(true).setMinValue(1)),
    ),
  new SlashCommandBuilder()
    .setName('studio')
    .setDescription('Czy studio przyjmuje zamówienia (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) =>
      o
        .setName('status')
        .setDescription('Otwarte czy przerwa?')
        .setRequired(true)
        .addChoices({ name: 'Otwarte – przyjmujemy zamówienia', value: 'otwarte' }, { name: 'Przerwa – nie przyjmujemy', value: 'przerwa' }),
    )
    .addStringOption((o) => o.setName('info').setDescription('np. Urlop do 10.12').setMaxLength(100)),
  new SlashCommandBuilder().setName('dzienne').setDescription('Wyślij teraz raport Dzienne LC (dzisiejszy, do tej chwili)').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder()
    .setName('kod')
    .setDescription('Kody rabatowe (administracja)')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Nowy kod rabatowy')
        .addStringOption((o) => o.setName('kod').setDescription('np. ZIMA10').setRequired(true).setMaxLength(20))
        .addIntegerOption((o) => o.setName('procent').setDescription('Ile % rabatu').setRequired(true).setMinValue(1).setMaxValue(90))
        .addIntegerOption((o) => o.setName('limit').setDescription('Ile razy można użyć (puste = bez limitu)').setMinValue(1))
        .addIntegerOption((o) => o.setName('dni').setDescription('Ile dni ważny (puste = bez końca)').setMinValue(1).setMaxValue(365)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń kod')
        .addStringOption((o) => o.setName('kod').setDescription('Który kod').setRequired(true).setMaxLength(20)),
    )
    .addSubcommand((s) => s.setName('lista').setDescription('Wszystkie kody i ile razy ich użyto')),
  new SlashCommandBuilder()
    .setName('ogloszenie')
    .setDescription('Wrzuć ładne ogłoszenie (tytuł, treść, obrazek, ping)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) =>
      o
        .setName('ping')
        .setDescription('Kogo oznaczyć?')
        .addChoices({ name: 'Nikogo', value: 'brak' }, { name: '@everyone', value: 'everyone' }, { name: '@here', value: 'here' }, { name: 'Wybraną rolę', value: 'rola' }),
    )
    .addRoleOption((o) => o.setName('rola').setDescription('Rola do oznaczenia (gdy ping = Wybraną rolę)'))
    .addChannelOption((o) => o.setName('kanal').setDescription('Gdzie wysłać (puste = kanał ogłoszeń)')),
  new SlashCommandBuilder()
    .setName('ankieta')
    .setDescription('Ankieta z przyciskami i wynikami na żywo')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addStringOption((o) => o.setName('pytanie').setDescription('np. Jaką usługę dodać do oferty?').setRequired(true).setMaxLength(150))
    .addStringOption((o) => o.setName('opcje').setDescription('2–5 odpowiedzi oddzielone średnikiem, np. Tak; Nie; Nie wiem').setRequired(true).setMaxLength(300))
    .addStringOption((o) => o.setName('czas').setDescription('Jak długo, np. 1d, 12h, 30m (domyślnie 1d)').setMaxLength(30))
    .addChannelOption((o) => o.setName('kanal').setDescription('Gdzie wysłać (puste = tutaj)')),
  new SlashCommandBuilder()
    .setName('poziom')
    .setDescription('Twój poziom lojalności i stały rabat')
    .addUserOption((o) => o.setName('osoba').setDescription('Czyj poziom sprawdzić (puste = Twój)')),
  new SlashCommandBuilder()
    .setName('dostepnosc')
    .setDescription('Ustaw swoją dostępność (kadra)')
    .addStringOption((o) =>
      o
        .setName('status')
        .setDescription('Jaki status?')
        .setRequired(true)
        .addChoices({ name: '🟢 Dostępny', value: 'dostepny' }, { name: '🟡 Zajęty', value: 'zajety' }, { name: '🔴 Offline', value: 'offline' }),
    )
    .addStringOption((o) => o.setName('info').setDescription('np. Wracam o 18:00').setMaxLength(60)),
  new SlashCommandBuilder()
    .setName('notatka')
    .setDescription('Notatki o klientach (zespół)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj notatkę o kliencie')
        .addUserOption((o) => o.setName('osoba').setDescription('O kim').setRequired(true))
        .addStringOption((o) => o.setName('tekst').setDescription('np. Płaci zawsze BLIKiem, lubi ciemne motywy').setRequired(true).setMaxLength(300)),
    )
    .addSubcommand((s) =>
      s
        .setName('lista')
        .setDescription('Notatki o kliencie')
        .addUserOption((o) => o.setName('osoba').setDescription('O kim').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń notatkę')
        .addUserOption((o) => o.setName('osoba').setDescription('O kim').setRequired(true))
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer notatki').setRequired(true).setMinValue(1)),
    ),
  new SlashCommandBuilder()
    .setName('szablon')
    .setDescription('Wyślij gotową odpowiedź w tickecie (zespół)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addStringOption((o) =>
      o
        .setName('nazwa')
        .setDescription('Który szablon?')
        .setRequired(true)
        .addChoices(...(config.szablony || []).slice(0, 25).map((s) => ({ name: s.nazwa, value: s.id }))),
    ),
  new SlashCommandBuilder()
    .setName('raport')
    .setDescription('Raport studia: obrót, zlecenia, ranking sprzedawców (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) =>
      o
        .setName('okres')
        .setDescription('Za jaki czas?')
        .addChoices({ name: 'Dzisiaj', value: 'dzien' }, { name: 'Ostatnie 7 dni', value: 'tydzien' }, { name: 'Ostatnie 30 dni', value: 'miesiac' }),
    ),
  new SlashCommandBuilder()
    .setName('drop')
    .setDescription('Odpal drop: kto pierwszy kliknie „Odbierz”, ten dostaje kod rabatowy (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addIntegerOption((o) => o.setName('procent').setDescription('Rabat w kodzie, np. 15').setMinValue(1).setMaxValue(90))
    .addIntegerOption((o) => o.setName('ilosc').setDescription('Ile osób wygrywa (domyślnie 1)').setMinValue(1).setMaxValue(20))
    .addIntegerOption((o) => o.setName('minuty').setDescription('Ile minut trwa drop (domyślnie 30)').setMinValue(1).setMaxValue(1440))
    .addStringOption((o) => o.setName('nagroda').setDescription('Inna nagroda zamiast kodu, np. Darmowy baner').setMaxLength(80)),
  new SlashCommandBuilder()
    .setName('adm')
    .setDescription('Administracja: powołania, awanse, degradacje, skład (zarząd)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('powolaj')
        .setDescription('Powołaj kogoś do administracji (przyjmuje na PV) albo wpisz obecną ADM do składu')
        .addUserOption((o) => o.setName('osoba').setDescription('Kogo?').setRequired(true))
        .addStringOption((o) => o.setName('stanowisko').setDescription('Na jakie stanowisko?').setRequired(true).addChoices({ name: 'Pomocnik', value: 'pomocnik' }, { name: 'Moderator', value: 'moderator' }, { name: 'Administrator', value: 'administracja' }, { name: 'Zarząd', value: 'zarzad' }))
        .addStringOption((o) => o.setName('tryb').setDescription('Powołanie (z akceptacją) czy wpis od razu').addChoices({ name: 'Powołanie – osoba przyjmuje na PV', value: 'powolanie' }, { name: 'Wpis do składu – od razu', value: 'wpis' }))
        .addBooleanOption((o) => o.setName('probny').setDescription('Z okresem próbnym?'))
        .addStringOption((o) => o.setName('powod').setDescription('Dlaczego ta osoba?').setMaxLength(300)),
    )
    .addSubcommand((s) => s.setName('awans').setDescription('Awans o szczebel wyżej').addUserOption((o) => o.setName('osoba').setDescription('Kogo?').setRequired(true)).addStringOption((o) => o.setName('powod').setDescription('Za co?').setMaxLength(300)))
    .addSubcommand((s) => s.setName('degradacja').setDescription('Degradacja o szczebel niżej').addUserOption((o) => o.setName('osoba').setDescription('Kogo?').setRequired(true)).addStringOption((o) => o.setName('powod').setDescription('Powód').setRequired(true).setMaxLength(300)))
    .addSubcommand((s) => s.setName('zdejmij').setDescription('Zdejmij z administracji').addUserOption((o) => o.setName('osoba').setDescription('Kogo?').setRequired(true)).addStringOption((o) => o.setName('powod').setDescription('Powód').setRequired(true).setMaxLength(300)))
    .addSubcommand((s) => s.setName('sklad').setDescription('Pokaż skład administracji')),
].map((c) => c.toJSON());

async function registerCommands(guild) {
  const rest = new REST({ version: '10' }).setToken(client.token);
  await rest
    .put(Routes.applicationGuildCommands(client.user.id, guild.id), { body: commands })
    .then(() => console.log(`✅ Komendy dodane na serwerze: ${guild.name}`))
    .catch((e) => console.error(`❌ Komendy (${guild.name}):`, e.message));
}

Object.assign(global, { commands, registerCommands });
