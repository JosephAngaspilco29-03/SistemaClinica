import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, of, switchMap, map } from 'rxjs';
import { User, LoginRequest } from '../models/auth.model';
import { Medico } from '../models/medico.model';
import { HistorialClinico } from '../models/historial-clinico.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  
  // undefined means state is unknown, null means not authenticated
  currentUser = signal<User | null | undefined>(undefined);

  login(credentials: LoginRequest): Observable<User> {
    return this.http.post<User>('/api/Auth/login', credentials).pipe(
      switchMap(user => this.enriquecerPerfilSiFalta(user)),
      tap(user => {
        this.currentUser.set(user);
      })
    );
  }

  register(data: any): Observable<User> {
    return this.http.post<User>('/api/Auth/registro', data);
  }

  logout(): Observable<any> {
    return this.http.post('/api/Auth/logout', {}).pipe(
      tap(() => this.clearSession()),
      catchError(() => {
        this.clearSession();
        return of(null);
      })
    );
  }

  me(): Observable<User | null> {
    return this.http.get<User>('/api/Auth/me').pipe(
      switchMap(user => user ? this.enriquecerPerfilSiFalta(user) : of(null)),
      tap(user => this.currentUser.set(user)),
      catchError(() => {
        this.clearSession();
        return of(null);
      })
    );
  }

  actualizarDatosPerfil(datos: { nombreCompleto?: string | null; especialidad?: string | null }): void {
    const actual = this.currentUser();
    if (!actual) return;
    this.currentUser.set({
      ...actual,
      nombreCompleto: datos.nombreCompleto ?? actual.nombreCompleto,
      especialidad: datos.especialidad !== undefined ? datos.especialidad : actual.especialidad
    });
  }

  formatearNombreProfesionalMedico(nombres: string, apellidos: string): string {
    const n = (nombres ?? '').trim();
    const a = (apellidos ?? '').trim();
    const base = `${n} ${a}`.trim();
    if (!base) return '';
    if (/^dr(a)?\./i.test(base)) return base;
    const primerNombre = n.split(/\s+/)[0] ?? '';
    const prefijo = /[aá]$/i.test(primerNombre) ? 'Dra.' : 'Dr.';
    return `${prefijo} ${base}`;
  }

  private enriquecerPerfilSiFalta(user: User): Observable<User> {
    if (user.nombreCompleto && (user.rol !== 'Medico' || user.especialidad)) {
      return of(user);
    }

    if (user.rol === 'Medico' && user.medicoId) {
      return this.http.get<Medico>(`/api/Medicos/${user.medicoId}`).pipe(
        map(m => ({
          ...user,
          nombreCompleto: this.formatearNombreProfesionalMedico(m.nombres, m.apellidos) || user.nombreCompleto,
          especialidad: (m.especialidades ?? []).map(e => e.nombre).join(', ') || user.especialidad || null
        })),
        catchError(() => of(user))
      );
    }

    if (user.rol === 'Paciente' && user.pacienteId) {
      return this.http.get<HistorialClinico>(`/api/HistorialClinico/paciente/${user.pacienteId}`).pipe(
        map(h => ({
          ...user,
          nombreCompleto: (h.pacienteNombre ?? '').trim() || user.nombreCompleto
        })),
        catchError(() => of(user))
      );
    }

    return of(user);
  }

  clearSession() {
    this.currentUser.set(null);
  }
}
