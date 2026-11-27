import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent {
  @Input() pageTitle = 'Dashboard';
  @Output() toggleMenu = new EventEmitter<void>();

  private authService = inject(AuthService);
  private router = inject(Router);

  get user() { return this.authService.currentUser(); }

  get userName(): string {
    const u = this.user;
    if (!u) return 'Usuario';
    return u.nombreCompleto?.trim() || u.nombreUsuario || 'Usuario';
  }

  get userRole(): string {
    const u = this.user;
    if (!u) return '';
    if (u.rol === 'Medico' && u.especialidad?.trim()) {
      return `Médico · ${u.especialidad.trim()}`;
    }
    return u.rol || '';
  }

  get userInitials(): string {
    const u = this.user;
    const raw = (u?.nombreCompleto?.trim() || u?.nombreUsuario?.trim() || 'US')
      .replace(/^dr(a)?\.\s*/i, '')
      .trim();
    const partes = raw.split(/\s+/).filter(Boolean);
    if (partes.length >= 2) {
      return (partes[0][0] + partes[1][0]).toUpperCase();
    }
    return (raw || 'US').substring(0, 2).toUpperCase();
  }

  logout() {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }
}
