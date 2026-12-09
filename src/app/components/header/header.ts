import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class Header {
  auth = inject(Auth);

  // Menú desplegable en móvil
  menuAbierto = signal(false);

  alternarMenu() {
    this.menuAbierto.update(abierto => !abierto);
  }

  cerrarMenu() {
    this.menuAbierto.set(false);
  }

  // Cierra el menú al elegir una opción (enlace o botón), no al tocar un hueco del panel
  cerrarSiEnlace(evento: Event) {
    const destino = evento.target as HTMLElement;
    if (destino.closest('a[routerLink], a[href]:not([href="#"]), button')) {
      this.cerrarMenu();
    }
  }

  scrollToForm() {
    document.getElementById('puestostrabajoyformulario')
      ?.scrollIntoView({ behavior: 'smooth' });
  }

  // 🔥 Nueva función para controlar el cierre de sesión
  cerrarSesion() {
    this.auth.logout(); // Ahora solo llama al servicio, y el servicio hará la recarga
  }
}
