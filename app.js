const http = require('http');
const url = require('url');
const fs = require('fs');
const EventEmitter = require('events');
const express = require('express');
const app = express();
app.use(express.json());
const bookEvents = new EventEmitter();
const books = [{ id: 1, title: 'JS Guide' }];
const loanHistory = { 1: ['Alice', 'Bob'] };
// daily report helper using FS
function logDaily(msg) {
  const file = `report-${new Date().toISOString().slice(0, 10)}.txt`;
  fs.appendFile(file, msg + '\n', () => {});
}
// blocking vs non-blocking FS
try {
  const syncData = fs.readFileSync(__filename, 'utf8');      // blocking
  console.log('Sync bytes:', syncData.length);
  fs.readFile(__filename, 'utf8', (e, data) => {             // non-blocking
    if (!e) console.log('Async bytes:', data.length);
  });
} catch (e) {}
// callback-based function for book loan history
function getLoanHistory(bookId, cb) {
  setTimeout(() => cb(null, loanHistory[bookId] || []), 100);
}
bookEvents.on('Book Issued', (book) => {
  console.log('Issued:', book.title);
  logDaily(`Book Issued: ${book.title}`);
});
// Express routes
app.get('/books', (req, res) => res.json(books));
app.post('/books/add', (req, res) => {
  const b = { id: books.length + 1, title: req.body.title || 'Untitled' };
  books.push(b);
  bookEvents.emit('Book Issued', b);
  res.json(b);
});
app.put('/books/:id', (req, res) => {
  const b = books.find(x => x.id == req.params.id);
  if (!b) return res.status(404).end();
  b.title = req.body.title || b.title;
  logDaily(`Book Updated: ${b.title}`);
  getLoanHistory(b.id, (err, history) => {
    res.json({ book: b, loanHistory: history });
  });
});
// raw HTTP server: /status and /search?title= using URL module
const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  if (parsed.pathname === '/status') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ status: 'ok' }));
  }
  if (parsed.pathname === '/search') {
    const title = (parsed.query.title || '').toLowerCase();
    const result = books.filter(b => b.title.toLowerCase().includes(title));
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(result));
  }
  app(req, res); // delegate everything else to Express
});
server.listen(3000, () => console.log('Server on http://localhost:3000'));