import { inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpInterceptorFn } from '@angular/common/http';

export interface User {id:number;name:string;role:'member'|'librarian'}
export interface Book {id:number;title:string;author:string;total_copies:number;available_copies:number}
export interface Loan {id:number;book_id:number;member_id:number;borrowed_at:string;due_at:string;returned_at:string|null;title:string;author:string;member_name:string;overdue:boolean}
@Injectable({providedIn:'root'})
export class LibraryApi {
 readonly selectedUser=signal<User|null>(null);
 private readonly http=inject(HttpClient);
 users(){return this.http.get<User[]>('/api/users');}
 books(search=''){return this.http.get<Book[]>('/api/books',{params:{search}});}
 myLoans(){return this.http.get<Loan[]>('/api/loans/my');}
 allLoans(){return this.http.get<Loan[]>('/api/loans');}
 borrow(bookId:number){return this.http.post(`/api/books/${bookId}/borrow`,{});}
 returnLoan(loanId:number){return this.http.post(`/api/loans/${loanId}/return`,{});}
}
export const activeUserInterceptor:HttpInterceptorFn=(req,next)=>{
 const user=inject(LibraryApi).selectedUser();
 return next(user?req.clone({setHeaders:{'x-user-id':String(user.id)}}):req);
};
