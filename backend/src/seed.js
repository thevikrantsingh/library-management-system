import { pathToFileURL } from 'node:url';
import { openDatabase } from './db.js';

export const books = [
 ['The Paper Garden','Mira Vale',4], ['Northbound','Elias Finch',1],
 ['The River Atlas','Nora Reed',3], ['Small Worlds','Avery Cole',2],
 ['Midnight Orchard','Lena Hart',1], ['A Map of Stars','Rowan Ellis',5],
 ['The Quiet Mountain','Sage Turner',2], ['Glass Harbor','Jamie Park',1],
 ['Tomorrow in Bloom','Morgan Lee',3], ['The Last Lantern','Quinn Blake',2]
];

export function seed(db) {
  db.transaction(() => {
    db.prepare('DELETE FROM loans').run();
    db.prepare('DELETE FROM books').run();
    db.prepare('DELETE FROM users').run();
    const user = db.prepare('INSERT INTO users(id,name,role) VALUES(?,?,?)');
    user.run(1,'Alex Morgan','member');
    user.run(2,'Jordan Casey','member');
    user.run(3,'Sam Taylor','librarian');
    const book = db.prepare('INSERT INTO books(id,title,author,total_copies,available_copies) VALUES(?,?,?,?,?)');
    books.forEach(([title,author,copies],i) => book.run(i+1,title,author,copies,copies));
  })();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const db = openDatabase();
  seed(db);
  db.close();
  console.log('Database seeded with 10 books and 3 mock users.');
}
