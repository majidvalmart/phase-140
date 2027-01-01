const http = require('node:http');
const { DatabaseSync } = require('node:sqlite');
const { version } = require('./package.json');
function app(path) {
  const db = new DatabaseSync(path);
  db.exec('CREATE TABLE IF NOT EXISTS marker (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL)');
  const server = http.createServer((req, res) => {
    const marker = db.prepare('SELECT value FROM marker WHERE id=1').get()?.value ?? null;
    const json = (code, data) => {
      res.writeHead(code, {'content-type': 'application/json'});
      res.end(JSON.stringify(data));
    };
    if (req.url === '/health' && req.method === 'GET') {
      const healthy = process.env.FAIL_VERSION !== version;
      return json(healthy ? 200 : 503, { version, healthy });
    }
    if (req.url === '/marker' && req.method === 'POST') {
      db.prepare('INSERT OR IGNORE INTO marker VALUES(1, ?)').run('trial-140');
      return json(200, {version, marker: 'trial-140'});
    }
    if (req.url === '/' && req.method === 'GET') return json(200, { version, marker });
    json(404, {error:'unknown route'});
  });
  server.once('close', () => db.close());
  return server;
}
module.exports = app;
if (require.main === module) app(process.env.DB_PATH || 'trial.sqlite').listen(Number(process.env.PORT || 3000), '0.0.0.0');
