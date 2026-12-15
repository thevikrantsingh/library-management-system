import { openDatabase } from './db.js';
import { createApp } from './app.js';
const db = openDatabase();
const port = Number(process.env.PORT || 3000);
createApp(db).listen(port,()=>console.log(`Library API running at http://localhost:${port}`));
