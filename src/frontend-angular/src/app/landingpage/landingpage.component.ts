import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ChatComponent } from '../chat/chat.component';
import { RemoteDesktopComponent } from '../remote-desktop/remote-desktop.component';
import { VirtualMachine } from '../models/virtualmachine';
import { environment } from '../../environments/environment';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-landingpage',
  standalone: true,
  imports: [CommonModule, ChatComponent, RemoteDesktopComponent],
  templateUrl: './landingpage.component.html',
  styleUrls: ['./landingpage.component.css']
})
export class LandingpageComponent implements OnInit, AfterViewInit {
  vm: VirtualMachine | undefined;
  isInteractionEnabled = false; // Default to read-only
  
  @ViewChild('chatComponent') chatComponent!: ChatComponent;
  @ViewChild('remoteDesktopComponent') remoteDesktopComponent!: RemoteDesktopComponent;

  constructor(
    private router: Router,
    private http: HttpClient
  ) {
    // Get VM data from router state
    const navigation = this.router.getCurrentNavigation();
    if (navigation && navigation.extras && navigation.extras.state) {
      this.vm = navigation.extras.state['vm'] as VirtualMachine;
    }
  }

  ngOnInit(): void {
    // If no VM data is found, redirect back to home
    if (!this.vm) {
      this.router.navigate(['/home']);
    }
  }
  
  ngAfterViewInit(): void {
    // Set initial state to read-only
    if (this.remoteDesktopComponent && this.remoteDesktopComponent.rfb) {
      this.remoteDesktopComponent.setViewOnly(!this.isInteractionEnabled);
    }
  }
  
  toggleInteraction(): void {
    this.isInteractionEnabled = !this.isInteractionEnabled;
    
    // Toggle the viewOnly property on the remote desktop component
    if (this.remoteDesktopComponent) {
      this.remoteDesktopComponent.setViewOnly(!this.isInteractionEnabled);
    }
  }
  
  disconnect(): void {
    if (!this.vm) {
      this.router.navigate(['/home']);

      return;
    }
    
    // 1. Close the chat websocket if it's open
    if (this.chatComponent) {
      this.chatComponent.disconnect();
    }
    
    // 2. Close the remote desktop connection if it's open
    if (this.remoteDesktopComponent && this.remoteDesktopComponent.rfb) {
      this.remoteDesktopComponent.rfb.disconnect();
    }
    
    // 3. Update the VM status to not in use
    const baseUrl = environment.apiUrl;
    const updatedVM = {
      ...this.vm,
      in_use: false
    };
    
    this.http.patch<VirtualMachine>(`${baseUrl}api/v1/vm/release/${this.vm.name}`, updatedVM)
      .subscribe({
        next: () => {
          console.log('VM status updated to not in use');
          // 4. Navigate back to home page
          this.router.navigate(['/home']);
        },
        error: (err) => {
          console.error('Error updating VM status:', err);
          // Still navigate back to home even if the update fails
          this.router.navigate(['/home']);
        }
      });
  }
}
