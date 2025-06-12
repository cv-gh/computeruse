import { Injectable, OnDestroy } from '@angular/core';
import { AuthService } from './auth.service';
import { Subscription, interval } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TokenRenewalService implements OnDestroy {
  private renewalSubscription: Subscription | null = null;
  // Default token refresh interval (14 minutes - tokens usually expire in 15-60 minutes)
  private readonly TOKEN_REFRESH_INTERVAL_MS = 14 * 60 * 1000;

  constructor(private authService: AuthService) {
    // Start token renewal process when user is authenticated
    this.authService.authStatus$.subscribe(isAuthenticated => {
      if (isAuthenticated) {
        this.startTokenRenewal();
      } else {
        this.stopTokenRenewal();
      }
    });
  }

  startTokenRenewal(): void {
    // Stop any existing renewal
    this.stopTokenRenewal();
    
    // Set up periodic token renewal
    this.renewalSubscription = interval(this.TOKEN_REFRESH_INTERVAL_MS)
      .subscribe(() => {
        if (this.authService.isAuthenticated()) {
          console.log('Renewing authentication token');
          this.authService.silentLogin()
            .catch(error => {
              console.error('Error renewing token:', error);
            });
        }
      });
      
    console.log('Token renewal service started');
  }

  stopTokenRenewal(): void {
    if (this.renewalSubscription) {
      this.renewalSubscription.unsubscribe();
      this.renewalSubscription = null;
      console.log('Token renewal service stopped');
    }
  }

  ngOnDestroy(): void {
    this.stopTokenRenewal();
  }
}
