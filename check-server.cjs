const http = require('http');
const req = http.get('http://127.0.0.1:5173/', (res) => {
  console.log('status:', res.statusCode);
  process.exit(0);
});
req.on('error', (e) => {
  console.log('nope:', e.message);
  process.exit(1);
});
req.setTimeout(3000, () => { console.log('timeout'); process.exit(2); });
