import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { environment } from '../../environments/environment.prod';
import { HttpClient } from '@angular/common/http';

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

  virtualMachines: any[] = [];
  selectedVM: any = null;
  showVmModal = false;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.http.get<any[]>('http://localhost:8000/api/v1/vm/')
      .subscribe(data => {
        this.virtualMachines = data;
      });
  }

  ngOnDestroy(): void {
    this.disconnect();
  }

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  connect(): void {
    let url = environment.production ? environment.apiUrl.replace('http', 'ws') + '/ws/cv' : 'ws://127.0.0.1:8000/ws/cv';
    console.log('Connecting to WebSocket:', url);
    this.socket = new WebSocket(url);

    this.socket.onopen = () => {
      this.isConnected = true;
      console.log('WebSocket connection established');
    };

    this.socket.onmessage = (event) => {
      // const response = JSON.parse(event.data);
      this.messages.push({
        content: event.data, //response.message,
        sender: 'bot'
      });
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
      
      // Send the message to the server
      this.socket!.send(JSON.stringify({ message: this.message }));
      
      // Clear the input field
      this.message = '';
    }
  }

  openVmModal() {
    this.showVmModal = true;
  }

  closeVmModal() {
    this.showVmModal = false;
  }

  selectVM(vm: any) {
    this.selectedVM = vm;
    this.showVmModal = false;
    // Optionally reset connection/message state here
  }

  private scrollToBottom(): void {
    try {
      this.messagesContainer.nativeElement.scrollTop = 
        this.messagesContainer.nativeElement.scrollHeight;
    } catch (err) {}
  }
}
