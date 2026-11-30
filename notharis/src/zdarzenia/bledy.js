// 🌙 Notharis Studio ︲ błędy połączenia
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// błędy połączenia / pojedynczych zapytań nie wyłączają bota – trafiają tylko do logów
client.on('error', (e) => console.error('⚠️ Błąd klienta Discord:', e.message));
client.on('shardError', (e) => console.error('⚠️ Błąd połączenia z Discordem:', e.message));
client.on('shardDisconnect', () => console.log('🔌 Rozłączono z Discordem – łączę ponownie...'));
client.on('shardResume', () => console.log('🔌 Połączenie wznowione'));
