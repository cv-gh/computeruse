import { Injectable } from '@angular/core';
import { MsalService } from '@azure/msal-angular';
import { BehaviorSubject, Observable } from 'rxjs';
import { EventType, InteractionRequiredAuthError, PublicClientApplication } from '@azure/msal-browser';
import { loginRequest } from '../app.config';
import { environment } from '../../environments/environment';
import { ErrorHandlingService } from './error-handling.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private authStatus = new BehaviorSubject<boolean>(false);
  public authStatus$ = this.authStatus.asObservable();
  
  public userInfo: {name: string, username: string} | null = null;

  constructor(
    private msalService: MsalService,
    private errorHandlingService: ErrorHandlingService
  ) {
    this.initializeMsal();
  }

  private initializeMsal(): void {
    this.msalService.instance.initialize()
      .then(() => {
        this.checkAndUpdateAuthStatus();
        // Listen for login/logout events
        this.msalService.instance.addEventCallback((event) => {
          if (event.eventType === EventType.LOGIN_SUCCESS || 
              event.eventType === EventType.LOGOUT_SUCCESS) {
            this.checkAndUpdateAuthStatus();
          }
        });
      })
      .catch((error: Error) => {
        this.errorHandlingService.handleError(error, 'MSAL initialization failed');
      });
  }

  public checkAndUpdateAuthStatus(): void {
    const accounts = this.msalService.instance.getAllAccounts();
    const isAuthenticated = accounts.length > 0;
    this.authStatus.next(isAuthenticated);
    
    if (isAuthenticated) {
      const account = accounts[0];
      
      // Debug: Log the actual account object to see what fields are available
      console.log('Auth account details:', {
        name: account.name,
        username: account.username,
        localAccountId: account.localAccountId,
        homeAccountId: account.homeAccountId,
        environment: account.environment,
        tenantId: account.tenantId,
        hasIdTokenClaims: !!account.idTokenClaims
      });
      
      // Use our dedicated method to extract user info from token claims
      this.refreshUserInfo();
    } else {
      this.userInfo = null;
      console.log('No account found, userInfo set to null');
    }
  }

  public login(): void {
    this.msalService.loginRedirect()
      .subscribe({
        next: () => {
          console.log('Login initiated');
          // The redirect will happen, so this code won't run until after the redirect back
        },
        error: (error: Error) => {
          this.errorHandlingService.handleError(error, 'Login failed');
        }
      });
  }

  public loginPopup(): Promise<any> {
    return new Promise((resolve, reject) => {
      this.msalService.loginPopup(loginRequest)
        .subscribe({
          next: (result) => resolve(result),
          error: (error: Error) => {
            this.errorHandlingService.handleError(error, 'Login popup failed');
            reject(error);
          }
        });
    });
  }

  public logout(): void {
    this.msalService.logoutRedirect({ postLogoutRedirectUri: window.location.origin })
      .subscribe({
        error: (error: Error) => {
          this.errorHandlingService.handleError(error, 'Logout failed');
        }
      });
  }

  public silentLogin(): Promise<void> {
    const accounts = this.msalService.instance.getAllAccounts();
    if (accounts.length === 0) {
      return Promise.reject('No accounts found');
    }

    const silentRequest = {
      scopes: loginRequest.scopes,
      account: accounts[0],
      forceRefresh: false
    };

    return this.msalService.instance.acquireTokenSilent(silentRequest)
      .then((response) => {
        console.log('Silent token acquisition successful', response);
        this.checkAndUpdateAuthStatus();
        // Explicitly refresh user info after token acquisition
        this.refreshUserInfo();
      })
      .catch(error => {
        console.error('Silent token acquisition failed', error);
        if (error instanceof InteractionRequiredAuthError) {
          // Fallback to interactive method if silent refresh fails
          return this.loginPopup();
        }
        throw error;
      });
  }

  // Helper method to get the current authenticated user
  public getAuthenticatedUser() {
    return this.userInfo;
  }
  
  // Helper method to check if the user is authenticated
  public isAuthenticated(): boolean {
    return this.msalService.instance.getAllAccounts().length > 0;
  }

  // Getter for user info with fallback values
  public getUserInfo(): { name: string, username: string } {
    // If we don't have user info but user is authenticated, try to refresh user info
    if (!this.userInfo && this.isAuthenticated()) {
      console.log('getUserInfo: userInfo is null but user is authenticated, refreshing user info');
      this.refreshUserInfo();
    }
    
    if (!this.userInfo) {
      console.log('getUserInfo: No user info available, returning default values');
      return { name: 'User', username: '' };
    }
    
    const result = {
      name: this.userInfo.name || this.userInfo.username || 'User',
      username: this.userInfo.username || this.userInfo.name || ''
    };
    
    console.log('getUserInfo returning:', result);
    return result;
  }
  
  // Helper method to get ID token claims
  private getIdTokenClaims(): any {
    const accounts = this.msalService.instance.getAllAccounts();
    if (accounts.length === 0) {
      return null;
    }
    
    const account = accounts[0];
    return account.idTokenClaims || {};
  }
  
  // Force refresh user info from token claims
  public refreshUserInfo(): void {
    const claims = this.getIdTokenClaims();
    if (!claims) {
      this.userInfo = null;
      return;
    }
    
    // Extract user information from claims
    const displayName = claims.name || claims.given_name || 
                       claims.displayName || 'User';
                       
    const email = claims.preferred_username || claims.email || 
                 claims.upn || claims.unique_name || '';
    
    this.userInfo = {
      name: displayName,
      username: email
    };
    
    console.log('Refreshed user info from token claims:', this.userInfo);
  }
}
