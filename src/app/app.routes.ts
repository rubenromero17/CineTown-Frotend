import { Routes } from '@angular/router';
import { Cartelera } from './cartelera/cartelera';
import { DetallePeliculaComponent } from './detalle-pelicula/detalle-pelicula';
import { CompraEntradasComponent } from './compra-entradas/compra-entradas';
import { ConfirmacionCompraComponent } from './confirmacion-compra/confirmacion-compra';
import { LoginComponent } from './login/login';
import { MisComprasComponent } from './mis-compras/mis-compras';
import { AdminUsuarios } from './admin-usuarios/admin-usuarios';
import { AdminInformes } from './admin-informes/admin-informes';
import { adminGuard, authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', component: Cartelera },
  { path: 'login', component: LoginComponent },
  { path: 'pelicula/:id', component: DetallePeliculaComponent },
  { path: 'comprar/:id', component: CompraEntradasComponent },
  { path: 'confirmacion/:codigo', component: ConfirmacionCompraComponent },
  { path: 'mis-compras', component: MisComprasComponent, canActivate: [authGuard] },
  { path: 'admin/usuarios', component: AdminUsuarios, canActivate: [adminGuard] },
  { path: 'admin/informes', component: AdminInformes, canActivate: [adminGuard] },
  { path: '**', redirectTo: '' },
];
