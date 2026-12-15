import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { LibraryApi, Book, Loan, User } from './api.service';

@Component({selector:'app-root',standalone:true,imports:[CommonModule,FormsModule,DatePipe],templateUrl:'./app.component.html'})
export class AppComponent implements OnInit {
 readonly api=inject(LibraryApi);
 users:User[]=[];books:Book[]=[];loans:Loan[]=[];
 search='';page:'catalogue'|'loans'='catalogue';busy=false;loading=false;
 notice='';error='';
 get user(){return this.api.selectedUser();}
 get activeCount(){return this.loans.length;}
 get availableCount(){return this.books.reduce((sum,b)=>sum+b.available_copies,0);}
 get overdueCount(){return this.loans.filter(l=>l.overdue).length;}
 ngOnInit(){this.api.users().subscribe({next:users=>{this.users=users;if(users.length)this.selectUser(users[0].id);},error:()=>this.showError('Cannot connect to server. Start the backend on port 3000.')});}
 selectUser(id:number|string){const user=this.users.find(u=>u.id===Number(id));if(!user)return;this.api.selectedUser.set(user);this.page='catalogue';this.search='';this.error='';this.notice='';this.refresh();}
 setPage(page:'catalogue'|'loans'){this.page=page;this.error='';this.notice='';this.refresh();}
 refresh(){if(!this.user)return;this.loading=true;if(this.page==='catalogue')this.api.books(this.search).subscribe({next:books=>{this.books=books;this.loading=false;},error:e=>this.fail(e)});else this.loadLoans();}
 loadLoans(){const request=this.user?.role==='member'?this.api.myLoans():this.api.allLoans();request.subscribe({next:loans=>{this.loans=loans;this.loading=false;},error:e=>this.fail(e)});}
 borrow(book:Book){if(this.busy)return;this.busy=true;this.api.borrow(book.id).subscribe({next:()=>{this.busy=false;this.notice=`You borrowed “${book.title}”. Due in 14 days.`;this.error='';this.refresh();},error:e=>this.fail(e)});}
 returnBook(loan:Loan){if(this.busy)return;this.busy=true;this.api.returnLoan(loan.id).subscribe({next:()=>{this.busy=false;this.notice=`“${loan.title}” returned successfully.`;this.error='';this.refresh();},error:e=>this.fail(e)});}
 private fail(error:HttpErrorResponse){this.busy=false;this.loading=false;this.showError(error.error?.error || 'Something went wrong. Please try again.');}
 private showError(message:string){this.error=message;this.notice='';}
}
