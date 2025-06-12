import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HeaderBarComponent } from "./header-bar/header-bar.component";
import { ChatComponent } from './chat/chat.component';
import { RemoteDesktopComponent } from './remote-desktop/remote-desktop.component';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderBarComponent, ChatComponent, RemoteDesktopComponent, CommonModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  title = 'computer-central-ui';

  isLoggedIn = false;
  username: string | null = null;

  constructor(private authService: AuthService) {}
  ngOnInit() {    
    // Subscribe to auth status changes
    this.authService.authStatus$.subscribe(isAuthenticated => {
      console.log('AppComponent: Auth status changed to', isAuthenticated);
      this.isLoggedIn = isAuthenticated;
      
      if (isAuthenticated) {
        // Use the getUserInfo method which handles null values
        const userInfo = this.authService.getUserInfo();
        this.username = userInfo.name;
        console.log('AppComponent: Set username to', this.username);
      } else {
        this.username = null;
        console.log('AppComponent: Set username to null (not authenticated)');
      }
    });
    
    // Always check auth status on component init
    this.authService.checkAndUpdateAuthStatus();
    
    // Try silent token renewal
    this.authService.silentLogin().catch((error) => {
      // Silent login not possible, user needs to login manually
      console.log('Silent login not possible:', error);
      // Ensure we still check auth status even if silent login fails
      this.authService.checkAndUpdateAuthStatus();
    });
  }
  
  login() {
    this.authService.login();
  }

  logout() {
    this.authService.logout();
  }
}
