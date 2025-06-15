import { Routes } from '@angular/router';
import { RemoteDesktopComponent } from './remote-desktop/remote-desktop.component';
import { MsalGuard, MsalRedirectComponent } from '@azure/msal-angular';
import { HomeComponent } from './home/home.component';
import { LandingpageComponent } from './landingpage/landingpage.component';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full'
  },
  {
    path: 'home',
    component: HomeComponent,
    canActivate: [MsalGuard],
    data: { animation: 'home' }
  },
  {
    path: 'landingpage',
    component: LandingpageComponent,
    canActivate: [MsalGuard],
    data: { animation: 'landingpage' }
  },
  {
    path: 'remote-desktop',
    component: RemoteDesktopComponent,
    canActivate: [MsalGuard],
    data: { animation: 'remote-desktop' }
  },
  {
    path: '**',
    redirectTo: 'home'
  }
];

