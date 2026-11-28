const { createApp } = require('./src/app');

const PORT = Number(process.env.PORT) || 3000;
const { app, db } = createApp();

const server = app.listen(PORT, () => {
  console.log(`User Profile Card Generator running at http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
