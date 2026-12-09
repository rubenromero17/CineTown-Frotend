import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../servicios/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class LoginComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  modo = signal<'login' | 'registro'>('login');
  enviando = signal(false);
  mensajeError = signal('');
  mensajeExito = signal('');
  mensajeAviso = signal('');

  loginEmail = '';
  loginContrasenia = '';

  regNombre = '';
  regEmail = '';
  regContrasenia = '';

  ngOnInit(): void {
    const motivo = this.route.snapshot.queryParamMap.get('motivo');
    if (motivo === 'compras') {
      this.mensajeAviso.set(
        'Acceso denegado: debes iniciar sesión o registrarte para ver Mis compras.',
      );
    }
  }

  cambiarModo(nuevoModo: 'login' | 'registro'): void {
    this.modo.set(nuevoModo);
    this.mensajeError.set('');
    this.mensajeExito.set('');
    this.mensajeAviso.set('');
  }

  enviarLogin(): void {
    if (this.enviando()) {
      return;
    }

    if (!this.loginEmail.trim() || !this.loginContrasenia) {
      this.mensajeError.set('Introduce tu correo electrónico y contraseña.');
      return;
    }

    this.enviando.set(true);
    this.mensajeError.set('');
    this.mensajeExito.set('');
    this.mensajeAviso.set('');

    this.authService
      .login({ email: this.loginEmail.trim(), contrasenia: this.loginContrasenia })
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => {
          this.router.navigate(['/']);
        },
        error: (err) => {
          if (err.status === 401 || err.status === 403) {
            this.mensajeError.set('Correo electrónico o contraseña incorrectos.');
          } else if (err.status === 0) {
            this.mensajeError.set('No se ha podido conectar con el servidor.');
          } else {
            this.mensajeError.set(
              err.error?.detail ||
              err.error?.mensaje ||
              err.error?.message ||
              'No se pudo iniciar sesión. Revisa tus datos.',
            );
          }
        },
      });
  }

  enviarRegistro(): void {
    if (this.enviando()) {
      return;
    }

    if (!this.regNombre.trim() || !this.regEmail.trim() || this.regContrasenia.length < 6) {
      this.mensajeError.set('Completa nombre, correo y contraseña (mínimo 6 caracteres).');
      return;
    }

    const emailRegistrado = this.regEmail.trim();

    this.enviando.set(true);
    this.mensajeError.set('');
    this.mensajeExito.set('');
    this.mensajeAviso.set('');

    this.authService
      .registro({
        nombre: this.regNombre.trim(),
        email: emailRegistrado,
        contrasenia: this.regContrasenia,
      })
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => {
          this.loginEmail = emailRegistrado;
          this.loginContrasenia = '';
          this.regNombre = '';
          this.regEmail = '';
          this.regContrasenia = '';
          this.mensajeError.set('');
          this.mensajeAviso.set('');
          this.modo.set('login');
          this.mensajeExito.set(
            'Cuenta creada correctamente. Introduce tu contraseña para iniciar sesión.',
          );
        },
        error: (err) => {
          if (err.status === 409) {
            this.mensajeError.set('Ya hay un usuario registrado con ese correo.');
          } else if (err.status === 0) {
            this.mensajeError.set('No se ha podido conectar con el servidor.');
          } else {
            this.mensajeError.set(
              err.error?.detail ||
              err.error?.mensaje ||
              err.error?.message ||
              'No se pudo completar el registro.',
            );
          }
        },
      });
  }
}
