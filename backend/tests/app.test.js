import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../src/db.js';
import { seed } from '../src/seed.js';
import { createApp } from '../src/app.js';

async function setup(fn) {
  const db=openDatabase(':memory:');seed(db);
  const server=createApp(db).listen(0);
  const base=`http://127.0.0.1:${server.address().port}`;
  const call=async(path, user,method='GET')=>{
    const response=await fetch(base+path,{method,headers:user?{'x-user-id':String(user)}:{}});
    return {status:response.status,body:await response.json()};
  };
  try { await fn({db,call}); } finally {await new Promise(resolve=>server.close(resolve));db.close();}
}

test('seed gives ten books and three users',()=>setup(async({call})=>{
  assert.equal((await call('/api/books',1)).body.length,10);
  assert.equal((await call('/api/users')).body.length,3);
}));

test('search matches both title and author',()=>setup(async({call})=>{
  assert.equal((await call('/api/books?search=orchard',1)).body.length,1);
  assert.equal((await call('/api/books?search=finch',1)).body.length,1);
}));

test('borrow decreases copies, due in 14 days, return restores copies',()=>setup(async({call})=>{
  const borrowed=await call('/api/books/2/borrow',1,'POST');
  assert.equal(borrowed.status,201);
  const days=(Date.parse(borrowed.body.due_at)-Date.parse(borrowed.body.borrowed_at))/86400000;
  assert.equal(days,14);
  assert.equal((await call('/api/books',1)).body.find(b=>b.id===2).available_copies,0);
  assert.equal((await call('/api/loans/my',1)).body.length,1);
  assert.equal((await call(`/api/loans/${borrowed.body.id}/return`,1,'POST')).status,200);
  assert.equal((await call('/api/books',1)).body.find(b=>b.id===2).available_copies,1);
  assert.equal((await call(`/api/loans/${borrowed.body.id}/return`,1,'POST')).status,409);
}));

test('borrowing limit is enforced in backend',()=>setup(async({call})=>{
  for(const id of [1,3,4]) assert.equal((await call(`/api/books/${id}/borrow`,1,'POST')).status,201);
  assert.equal((await call('/api/books/6/borrow',1,'POST')).status,409);
}));

test('only one borrower receives the last copy',()=>setup(async({call})=>{
  const results=await Promise.all([call('/api/books/2/borrow',1,'POST'),call('/api/books/2/borrow',2,'POST')]);
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
}));

test('role access and ownership are enforced',()=>setup(async({call})=>{
  assert.equal((await call('/api/loans',1)).status,403);
  assert.equal((await call('/api/loans/my',3)).status,403);
  assert.equal((await call('/api/books/1/borrow',3,'POST')).status,403);
  const loan=await call('/api/books/1/borrow',1,'POST');
  assert.equal((await call(`/api/loans/${loan.body.id}/return`,2,'POST')).status,403);
  assert.equal((await call('/api/loans',3)).body.length,1);
  assert.equal((await call(`/api/loans/${loan.body.id}/return`,3,'POST')).status,200);
}));

test('overdue loan is marked correctly',()=>setup(async({call,db})=>{
  const loan=await call('/api/books/1/borrow',1,'POST');
  db.prepare('UPDATE loans SET due_at=? WHERE id=?').run('2020-01-01T00:00:00.000Z',loan.body.id);
  assert.equal((await call('/api/loans/my',1)).body[0].overdue,true);
}));
