import express from 'express';
import cors from 'cors';

const MS_DAY = 86_400_000;
const isValidId = id => Number.isSafeInteger(Number(id)) && Number(id) > 0;
const formatLoan = row => ({...row, overdue: row.returned_at === null && Date.parse(row.due_at) < Date.now()});

export function createApp(db) {
  const app = express();
  app.use(cors({origin: process.env.CLIENT_ORIGIN || 'http://localhost:4200'}));
  app.use(express.json());
  const getUser = id => db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  const actor = (req,res,next) => {
    const id = req.get('x-user-id');
    if (!isValidId(id)) return res.status(401).json({error:'Select a mock user first'});
    req.actor = getUser(Number(id));
    if (!req.actor) return res.status(401).json({error:'Unknown mock user'});
    next();
  };
  const permit = role => (req,res,next) => req.actor.role === role ? next() : res.status(403).json({error:`Only ${role}s may do this`});
  const loansQuery = `SELECT l.id,l.book_id,l.member_id,l.borrowed_at,l.due_at,l.returned_at,
      b.title,b.author,u.name AS member_name FROM loans l
      JOIN books b ON b.id=l.book_id JOIN users u ON u.id=l.member_id`;

  app.get('/api/health', (_,res) => res.json({ok:true}));
  app.get('/api/users', (_,res) => res.json(db.prepare('SELECT * FROM users ORDER BY id').all()));
  app.use('/api',actor);
  app.get('/api/books', (req,res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
    res.json(db.prepare(`SELECT * FROM books WHERE lower(title) LIKE ? ESCAPE '\\' OR lower(author) LIKE ? ESCAPE '\\' ORDER BY title`).all(pattern,pattern));
  });
  app.get('/api/loans/my',permit('member'),(req,res) => res.json(db.prepare(`${loansQuery} WHERE l.member_id=? AND l.returned_at IS NULL ORDER BY l.due_at`).all(req.actor.id).map(formatLoan)));
  app.get('/api/loans',permit('librarian'),(req,res) => res.json(db.prepare(`${loansQuery} WHERE l.returned_at IS NULL ORDER BY l.due_at`).all().map(formatLoan)));

  const borrow = db.transaction((bookId, memberId) => {
    const book = db.prepare('SELECT id,available_copies FROM books WHERE id=?').get(bookId);
    if (!book) return {status:404,error:'Book not found'};
    const count = db.prepare('SELECT COUNT(*) AS count FROM loans WHERE member_id=? AND returned_at IS NULL').get(memberId).count;
    if (count >= 3) return {status:409,error:'You may have at most 3 active loans'};
    const update = db.prepare('UPDATE books SET available_copies=available_copies-1 WHERE id=? AND available_copies>0').run(bookId);
    if (!update.changes) return {status:409,error:'This book is no longer available'};
    const borrowed = new Date();
    const due = new Date(borrowed.getTime()+14*MS_DAY);
    const result = db.prepare('INSERT INTO loans(book_id,member_id,borrowed_at,due_at) VALUES(?,?,?,?)').run(bookId,memberId,borrowed.toISOString(),due.toISOString());
    return {status:201,loan:{id:Number(result.lastInsertRowid),book_id:bookId,member_id:memberId,borrowed_at:borrowed.toISOString(),due_at:due.toISOString()}};
  });

  app.post('/api/books/:id/borrow',permit('member'),(req,res) => {
    if (!isValidId(req.params.id)) return res.status(400).json({error:'Invalid book ID'});
    const result = borrow(Number(req.params.id),req.actor.id);
    res.status(result.status).json(result.loan || {error:result.error});
  });

  const returnBook = db.transaction((loanId,user) => {
    const loan = db.prepare('SELECT * FROM loans WHERE id=?').get(loanId);
    if (!loan) return {status:404,error:'Loan not found'};
    if (loan.returned_at) return {status:409,error:'Book already returned'};
    if (user.role==='member' && loan.member_id!==user.id) return {status:403,error:'You can only return your own loans'};
    db.prepare('UPDATE loans SET returned_at=? WHERE id=?').run(new Date().toISOString(),loanId);
    db.prepare('UPDATE books SET available_copies=available_copies+1 WHERE id=?').run(loan.book_id);
    return {status:200,message:'Book returned successfully'};
  });
  app.post('/api/loans/:id/return',(req,res) => {
    if (!isValidId(req.params.id)) return res.status(400).json({error:'Invalid loan ID'});
    const result=returnBook(Number(req.params.id),req.actor);
    res.status(result.status).json(result.error ? {error:result.error} : {message:result.message});
  });
  app.use((err,req,res,next)=>{ console.error(err);res.status(500).json({error:'Unexpected server error'}); });
  return app;
}
