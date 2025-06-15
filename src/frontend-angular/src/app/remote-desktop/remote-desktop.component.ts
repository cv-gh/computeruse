import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { RemoteMachineService } from '../services/remote-machine.service';
import { Subscription } from 'rxjs';
import RFB from 'novnc-core';
import { VirtualMachine } from '../models/virtualmachine';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-remote-desktop',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './remote-desktop.component.html',
  styleUrl: './remote-desktop.component.css'
})

// implements OnInit, OnDestroy, AfterViewInit
export class RemoteDesktopComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('vncContainer', { static: true }) vncContainer!: ElementRef;
  public rfb!: RFB;
  vm: VirtualMachine | undefined;
  connectionError: string | null = null;
  viewOnly = true; // Default to view-only mode

  constructor(private router: Router) {
    // Get VM data from router state
    const navigation = this.router.getCurrentNavigation();
    if (navigation && navigation.extras && navigation.extras.state) {
      this.vm = navigation.extras.state['vm'] as VirtualMachine;
    }
  }

  ngOnInit(): void {
    // If the component is loaded directly, try to get VM info from parent route state
    if (!this.vm) {
      const state = history.state;
      if (state && state.vm) {
        this.vm = state.vm;
      }
    }
  }

  ngAfterViewInit(): void {
    if (this.vm) {
      this.connectToVm(this.vm);
    } else {
      this.connectionError = 'No workstation information available.';
    }
  }

  connectToVm(vm: VirtualMachine): void {
    try {
      // Check if we're on HTTPS and adjust protocol accordingly
      const protocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
      
      // Format the IP address by replacing dots with hyphens
      const formattedIp = vm.ip_address.replace(/\./g, '-');
      
      // Get the API URL from environment, without protocol and trailing slash
      const apiBaseUrl = environment.apiUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
      
      // Format the WebSocket URL
      const url = `${protocol}${apiBaseUrl}/api/v1/remote/${formattedIp}`;
      
      console.log(`Attempting to connect to: ${url}`);
      
      // Create options object with proper settings for connecting through a WebSocket proxy
      const options = {
        credentials: { password: '' }, // Add appropriate password handling as needed
        wsProtocols: [], // Do not send any WebSocket protocols
        shared: true,
        repeaterID: '',
      };
      
      if (this.rfb) {
        // Disconnect any existing connection first
        this.rfb.disconnect();
      }
      
      this.rfb = new RFB(this.vncContainer.nativeElement, url, options);

      // Add various event listeners
      this.rfb.addEventListener('credentialsrequired', (e: any) => {
        console.log('VNC credentials required');
        this.rfb.sendCredentials({ password: '' });
      });

      this.rfb.addEventListener('connect', () => {
        console.log('Connected to VNC server');
        this.connectionError = null;
      });

      this.rfb.addEventListener('disconnect', (e: any) => {
        console.log('Disconnected from VNC server', e);
        if (e.detail && e.detail.clean) {
          this.connectionError = 'Disconnected from remote desktop.';
        } else {
          this.connectionError = 'Connection to remote desktop failed: ' + (e.detail ? e.detail.reason : 'Unknown error');
        }
      });
    } catch (error) {
      console.error('Error initializing RFB:', error);
      this.connectionError = 'Failed to initialize remote desktop connection: ' + (error instanceof Error ? error.message : String(error));
    }
  }
  
  // Method to toggle view-only mode
  setViewOnly(viewOnly: boolean): void {
    this.viewOnly = viewOnly;
    console.log(`Remote desktop interaction mode set to: ${viewOnly ? 'View Only' : 'Interactive'}`);
  }

  ngOnDestroy(): void {
    if (this.rfb) {
      this.rfb.disconnect();
    }
  }
}