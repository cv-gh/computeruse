import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { RouterLink } from '@angular/router';
@Component({
  selector: 'app-header-bar',
  templateUrl: './header-bar.component.html',
  styleUrls: ['./header-bar.component.css'],
  imports: [CommonModule, RouterLink],
  standalone: true
})
export class HeaderBarComponent implements OnInit, OnDestroy {
  public isLoggedIn: boolean = false;
  public username: string = '';
  private readonly _destroying$ = new Subject<void>();

  constructor(private authService: AuthService) { }
  
  ngOnInit(): void {
    // Subscribe to auth status changes
    this.authService.authStatus$
      .pipe(takeUntil(this._destroying$))
      .subscribe(async isAuthenticated => {
        this.isLoggedIn = isAuthenticated;
        if (isAuthenticated) {
          const userInfo = await this.authService.getUserInfo();
          this.username = userInfo?.name || 'User';
        } else {
          this.username = '';
        }
        console.log('Auth status updated:', { 
          isAuthenticated, 
          username: this.username 
        });
      });
    
    // Check auth status on init
    this.authService.checkAndUpdateAuthStatus();
  }

  ngOnDestroy(): void {
    this._destroying$.next(undefined);
    this._destroying$.complete();
  }

  login(): void {
    console.log('Login clicked - about to call authService.login()');
    // Check current auth status before login
    const accounts = this.authService['msalService'].instance.getAllAccounts();
    console.log('Current accounts before login:', accounts);
    
    this.authService.login();
  }

  logout(): void {
    console.log('Logout clicked');
    this.authService.logout();
  }
}
