import { Routes } from '@angular/router';
import { Cartelera } from './cartelera/cartelera';

export const routes: Routes = [
  {
    path: '',
    component: Cartelera,
  },
  {
    path: '**',
    redirectTo: '',
  },
];
