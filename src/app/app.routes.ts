import { Routes } from '@angular/router';
import { Cartelera } from './cartelera/cartelera';
import { DetallePeliculaComponent } from './detalle-pelicula/detalle-pelicula';

export const routes: Routes = [
  { path: '', component: Cartelera },
  { path: 'pelicula/:id', component: DetallePeliculaComponent },
  { path: '**', redirectTo: '' },
];
