// Start prawdziwego src/index.js z bazą w pamięci i fałszywym tokenem: baza ma się połączyć, logowanie odrzucone czytelnie
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const { spawn } = require('child_process');
(async () => {
  const repl = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const env = { ...process.env, TOKEN: 'fake.token.value', MONGODB_URI: repl.getUri('boot'), DATA_ENCRYPTION_KEY: 'x'.repeat(32), AUTO_DEPLOY_COMMANDS: 'false' };
  const p = spawn('node', ['src/index.js'], { cwd: require('path').join(__dirname, '..'), env });
  let out = '';
  p.stdout.on('data', (d) => (out += d));
  p.stderr.on('data', (d) => (out += d));
  const code = await new Promise((r) => {
    p.on('exit', r);
    setTimeout(() => p.kill('SIGTERM'), 25000);
  });
  console.log(out.trim().split('\n').slice(0, 12).join('\n'));
  console.log('exit', code);
  const p2 = spawn('node', ['src/index.js'], { cwd: require('path').join(__dirname, '..'), env: { PATH: process.env.PATH } });
  let o2 = '';
  p2.stderr.on('data', (d) => (o2 += d));
  p2.stdout.on('data', (d) => (o2 += d));
  await new Promise((r) => p2.on('exit', r));
  console.log('bez .env:', o2.trim());
  await repl.stop();
})();
