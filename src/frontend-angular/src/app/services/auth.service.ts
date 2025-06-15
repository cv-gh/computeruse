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
  private msalInitialized = false;
  private msalInitPromise: Promise<void> | null = null;

  constructor(
    private msalService: MsalService,
    private errorHandlingService: ErrorHandlingService
  ) {
    this.msalInitPromise = this.initializeMsal();
  }

  private initializeMsal(): Promise<void> {
    return this.msalService.instance.initialize()
      .then(() => {
        this.msalInitialized = true;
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
        throw error; // Re-throw to propagate error to callers
      });
  }

  // Public method to ensure MSAL is initialized before using it
  public ensureInitialized(): Promise<void> {
    return this.msalInitPromise || Promise.resolve();
  }

  public async checkAndUpdateAuthStatus(): Promise<void> {
    await this.ensureInitialized();
    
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

  // Make other methods async to ensure MSAL is initialized

  public async login(): Promise<void> {
    await this.ensureInitialized();
    
    try {
      console.log('AuthService: Starting login redirect with config:', {
        scopes: loginRequest.scopes,
        redirectUri: environment.azureRedirectUri
      });
      this.msalService.loginRedirect(loginRequest);
    } catch (error) {
      console.error('Login redirect error:', error);
      this.errorHandlingService.handleError(error as Error, 'Login failed');
    }
  }

  public async loginPopup(): Promise<any> {
    await this.ensureInitialized();
    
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

  public async logout(): Promise<void> {
    await this.ensureInitialized();
    
    try {
      console.log('AuthService: Starting logout redirect');
      this.msalService.logoutRedirect({
        postLogoutRedirectUri: window.location.origin
      });
    } catch (error) {
      console.error('Logout redirect error:', error);
      this.errorHandlingService.handleError(error as Error, 'Logout failed');
    }
  }

  public async silentLogin(): Promise<void> {
    await this.ensureInitialized();
    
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
  public async getAuthenticatedUser() {
    await this.ensureInitialized();
    return this.userInfo;
  }
  
  // Helper method to check if the user is authenticated
  public async isAuthenticated(): Promise<boolean> {
    await this.ensureInitialized();
    return this.msalService.instance.getAllAccounts().length > 0;
  }

  // Getter for user info with fallback values
  public async getUserInfo(): Promise<{ name: string, username: string }> {
    await this.ensureInitialized();
    
    // If we don't have user info but user is authenticated, try to refresh user info
    if (!this.userInfo && await this.isAuthenticated()) {
      console.log('getUserInfo: userInfo is null but user is authenticated, refreshing user info');
      await this.refreshUserInfo();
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
  private async getIdTokenClaims(): Promise<any> {
    await this.ensureInitialized();
    
    const accounts = this.msalService.instance.getAllAccounts();
    if (accounts.length === 0) {
      return null;
    }
    
    const account = accounts[0];
    return account.idTokenClaims || {};
  }
  
  // Force refresh user info from token claims
  public async refreshUserInfo(): Promise<void> {
    await this.ensureInitialized();
    
    const claims = await this.getIdTokenClaims();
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
