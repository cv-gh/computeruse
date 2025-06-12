import { Routes } from '@angular/router';
import { RemoteDesktopComponent } from './remote-desktop/remote-desktop.component';
import { MsalGuard, MsalRedirectComponent } from '@azure/msal-angular';

export const routes: Routes = [
  {
    path: '',
    component: RemoteDesktopComponent,
    canActivate: [MsalGuard]
  },
  { 
    path: 'remote-desktop', 
    component: RemoteDesktopComponent,
    canActivate: [MsalGuard]
  },
  { path: 'auth', component: MsalRedirectComponent }
];

