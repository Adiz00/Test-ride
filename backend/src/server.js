const http = require('http');
const dotenv = require('dotenv');
const app = require('./app');
const connectDatabase = require('./config/db');
const { initSocket } = require('./utils/socket');

dotenv.config();

const PORT = process.env.PORT || 4000;

async function start() {
  await connectDatabase(process.env.MONGO_URI);

  const server = http.createServer(app);
  const io = initSocket(server);
  app.set('io', io);

  server.listen(PORT, () => {
    console.log(`Backend listening on http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
