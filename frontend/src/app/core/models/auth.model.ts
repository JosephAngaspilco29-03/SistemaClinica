export interface User {
  id: number;
  nombreUsuario: string;
  rol: string;
  pacienteId?: number | null;
  medicoId?: number | null;
  nombreCompleto?: string | null;
  especialidad?: string | null;
}

export interface LoginRequest {
  nombreUsuario: string;
  password: string;
}
