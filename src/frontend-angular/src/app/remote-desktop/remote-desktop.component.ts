import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RemoteMachineService } from '../services/remote-machine.service';
import { Subscription } from 'rxjs';
import RFB from 'novnc-core';

@Component({
  selector: 'app-remote-desktop',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './remote-desktop.component.html',
  styleUrl: './remote-desktop.component.css'
})

// implements OnInit, OnDestroy, AfterViewInit
export class RemoteDesktopComponent implements AfterViewInit {
  @ViewChild('vncContainer', { static: true }) vncContainer!: ElementRef;
  private rfb!: RFB;

  ngAfterViewInit(): void {
    const url = 'ws://10.0.0.4:6080';
    this.rfb = new RFB(this.vncContainer.nativeElement, url, {
      credentials: { password: '' }
    });

    this.rfb.addEventListener('credentialsrequired', (e: Event) => {
      this.rfb.sendCredentials({ password: 'your-password' });
    });

    this.rfb.addEventListener('connect', () => {
      console.log('Connected to VNC server');
    });

    this.rfb.addEventListener('disconnect', () => {
      console.log('Disconnected from VNC server');
    });
  }


  ngOnDestroy(): void {
    this.rfb?.disconnect();
  }
}