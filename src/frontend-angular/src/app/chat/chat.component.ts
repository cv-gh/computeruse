import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { environment } from '../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';
import { VirtualMachine } from '../models/virtualmachine';

interface ChatMessage {
  content: string;
  sender: 'user' | 'bot';
}

@Component({
  selector: 'app-chat',
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class ChatComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;
  
  message = '';
  messages: ChatMessage[] = [];
  isConnected = false;
  socket?: WebSocket;
  
  // User information from MSAL
  userInfo: { name: string, username: string } | null = null;
  
  // Selected VM information
  selectedVM: VirtualMachine | null = null;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private router: Router
  ) {}

  async ngOnInit(): Promise<void> {
    // Get the logged-in user from MSAL
    try {
      await this.authService.ensureInitialized();
      this.userInfo = await this.authService.getUserInfo();
      console.log('User info retrieved:', this.userInfo);
    } catch (error) {
      console.error('Failed to get user info:', error);
      this.userInfo = { name: 'Anonymous', username: 'anonymous' };
    }
    
    // Get the selected VM from router state
    const state = history.state;
    if (state && state.vm) {
      this.selectedVM = state.vm as VirtualMachine;
      console.log('Selected VM:', this.selectedVM);
    } else {
      // Try to get from current route
      const navigation = this.router.getCurrentNavigation();
      if (navigation?.extras?.state?.['vm']) {
        this.selectedVM = navigation.extras.state['vm'] as VirtualMachine;
        console.log('VM from navigation:', this.selectedVM);
      } else {
        console.warn('No VM information found in router state');
      }
    }
  }

  ngOnDestroy(): void {
    this.disconnect();
  }

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  connect(): void {
    // Use logged in username and selected VM IP
    const username = this.userInfo?.username || 'anonymous';
    const vmIp = this.selectedVM?.ip_address || '127.0.0.1';
    
    // convert ip to string from 10.0.0.1 to 10-0-0-1 without base64
    const vmIpAddress = vmIp.split('.').join('-');

    // Build WebSocket URL with user and VM info
    let url = environment.production 
      ? `${environment.apiUrl.replace('http', 'ws')}api/v1/ws/${username}/${vmIpAddress}`
      : `ws://127.0.0.1:8000/ws/${username}/${vmIpAddress}`;

    console.log(`Connecting to WebSocket with user ${username} and VM IP ${vmIpAddress}`);
    console.log('WebSocket URL:', url);
    
    this.socket = new WebSocket(url);

    this.socket.onopen = () => {
      this.isConnected = true;
      console.log('WebSocket connection established');
      
      // Send initial connection message with user and VM info
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        this.socket.send(JSON.stringify({
          type: 'connection_info',
          username: username,
          vmIp: vmIp,
          vmName: this.selectedVM?.name || 'Unknown VM'
        }));
      }
    };

    this.socket.onmessage = (event) => {
      try {
        // Try to parse as JSON first
        const data = JSON.parse(event.data);
        this.messages.push({
          content: data.message || event.data,
          sender: 'bot'
        });
      } catch {
        // If parsing fails, treat as plain text
        this.messages.push({
          content: event.data,
          sender: 'bot'
        });
      }
    };

    this.socket.onclose = () => {
      this.isConnected = false;
      console.log('WebSocket connection closed');
    };

    this.socket.onerror = (error) => {
      console.error('WebSocket error:', error);
      this.isConnected = false;
    };
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.close();
      this.isConnected = false;
    }
  }

  sendMessage(): void {
    if (this.message.trim() && this.isConnected) {
      // Add the user message to the chat
      this.messages.push({
        content: this.message,
        sender: 'user'
      });
      
      // Send the message to the server with user and VM information
      this.socket!.send(JSON.stringify({
        message: this.message,
        username: this.userInfo?.username,
        vmIp: this.selectedVM?.ip_address 
      }));
      
      // Clear the input field
      this.message = '';
    }
  }

  private scrollToBottom(): void {
    try {
      this.messagesContainer.nativeElement.scrollTop = 
        this.messagesContainer.nativeElement.scrollHeight;
    } catch (err) {}
  }
}
