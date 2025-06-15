import { Component, OnInit, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HeaderBarComponent } from "./header-bar/header-bar.component";
import { ChatComponent } from './chat/chat.component';
import { RemoteDesktopComponent } from './remote-desktop/remote-desktop.component';
import { AuthService } from './services/auth.service';
import { MsalService, MsalBroadcastService } from '@azure/msal-angular';
import { Subject, firstValueFrom } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';
import { InteractionStatus } from '@azure/msal-browser';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderBarComponent, CommonModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'computer-app';

  private readonly _destroying$ = new Subject<void>();
  isAuthenticated = false;
  isLoggedIn = false;
  username: string | null = null;

  constructor(
    private authService: AuthService,
    private msalService: MsalService,
    private msalBroadcastService: MsalBroadcastService
  ) {}

  // This function determines the animation state based on the route
  prepareRoute(outlet: RouterOutlet) {
    return;
  }

  async ngOnInit(): Promise<void> {
    try {
      await this.authService.ensureInitialized();
      this.isAuthenticated = this.msalService.instance.getAllAccounts().length > 0;

      this.msalBroadcastService.inProgress$
        .pipe(
          filter((status: InteractionStatus) => status === InteractionStatus.None),
          takeUntil(this._destroying$)
        )
        .subscribe(() => {
          this.isAuthenticated = this.msalService.instance.getAllAccounts().length > 0;
        });
      
      this.authService.authStatus$.subscribe(isAuthenticated => {
        console.log('AppComponent: Auth status changed to', isAuthenticated);
        this.isLoggedIn = isAuthenticated;
        
        if (isAuthenticated) {
          this.authService.getUserInfo().then(userInfo => {
            this.username = userInfo.name;
            console.log('AppComponent: Set username to', this.username);
          });
        } else {
          this.username = null;
          console.log('AppComponent: Set username to null (not authenticated)');
        }
      });
      
      this.authService.checkAndUpdateAuthStatus();
      
      try {
        await this.authService.silentLogin();
      } catch (error) {
        console.log('Silent login not possible:', error);
        this.authService.checkAndUpdateAuthStatus();
      }

      // Handle the redirect callback
      try {
        const response = await this.msalService.instance.handleRedirectPromise();
        if (response) {
          this.authService.checkAndUpdateAuthStatus();
        }
      } catch (error) {
        console.error('Error handling redirect:', error);
      }
    } catch (error) {
      console.error('Error in app component initialization:', error);
    }
  }
  
  ngOnDestroy(): void {
    this._destroying$.next(undefined);
    this._destroying$.complete();
  }

  login() {
    this.authService.login();
  }

  logout() {
    this.authService.logout();
  }
}