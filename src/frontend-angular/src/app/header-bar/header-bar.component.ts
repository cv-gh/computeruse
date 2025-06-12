import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-header-bar',
  templateUrl: './header-bar.component.html',
  styleUrls: ['./header-bar.component.css'],
  imports: [CommonModule],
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
      .subscribe(isAuthenticated => {
        this.isLoggedIn = isAuthenticated;
        if (isAuthenticated) {
          // Use the getUserInfo method which handles null values
          const userInfo = this.authService.getUserInfo();
          this.username = userInfo.name;
        } else {
          this.username = '';
        }
        console.log('Auth status updated:', { 
          isAuthenticated, 
          username: this.username 
        });
      });
    
    // Ensure we check auth status when component initializes
    this.authService.checkAndUpdateAuthStatus();
  }

  ngOnDestroy(): void {
    this._destroying$.next(undefined);
    this._destroying$.complete();
  }

  login(): void {
    this.authService.login();
  }

  logout(): void {
    console.log('Logout clicked');
    this.authService.logout();
  }
}
