import type {
  AppConfig,
  Appointment,
  AuthStatusResponse,
  AuthUser,
  CashflowEntry,
  Client,
  EmittedDocument,
  LiveDollarResponse,
  Reservation,
  SaleInfo,
  UserRole,
  Vehicle,
  VehicleStatus,
} from '../types/vehicle';
import { compressImageFile } from './imageCompress';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message =
      res.status === 413
        ? 'La imagen es demasiado pesada para el servidor (máx. 4.5 MB). Probá con otra foto.'
        : `Error HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  // Auth & Users
  async getAuthStatus(): Promise<AuthStatusResponse> {
    const res = await fetch('/api/auth/status', { credentials: 'include' });
    return handleResponse<AuthStatusResponse>(res);
  },

  async setupAdmin(payload: {
    nombre: string;
    email: string;
    password: string;
    agenciaNombre?: string;
  }): Promise<{ user: AuthUser }> {
    const res = await fetch('/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<{ user: AuthUser }>(res);
  },

  async login(email: string, password: string): Promise<{ user: AuthUser }> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });
    return handleResponse<{ user: AuthUser }>(res);
  },

  async logout(): Promise<{ ok: boolean }> {
    const res = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    return handleResponse<{ ok: boolean }>(res);
  },

  async listUsers(): Promise<AuthUser[]> {
    const res = await fetch('/api/usuarios', { credentials: 'include' });
    return handleResponse<AuthUser[]>(res);
  },

  async createUser(payload: {
    nombre: string;
    email: string;
    password: string;
    rol: UserRole;
  }): Promise<AuthUser> {
    const res = await fetch('/api/usuarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<AuthUser>(res);
  },

  async updateUser(
    id: string,
    payload: { nombre?: string; rol?: UserRole; activo?: boolean; password?: string }
  ): Promise<AuthUser> {
    const res = await fetch(`/api/usuarios/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return handleResponse<AuthUser>(res);
  },

  async deleteUser(id: string): Promise<{ ok: boolean; id: string }> {
    const res = await fetch(`/api/usuarios/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    return handleResponse<{ ok: boolean; id: string }>(res);
  },

  // Config
  async getConfig(): Promise<AppConfig> {
    const res = await fetch('/api/config');
    return handleResponse<AppConfig>(res);
  },

  async updateConfig(payload: Partial<AppConfig>): Promise<AppConfig> {
    const res = await fetch('/api/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<AppConfig>(res);
  },

  async getLiveDollar(force = false): Promise<LiveDollarResponse> {
    const res = await fetch(`/api/dolar/live${force ? '?force=true' : ''}`);
    return handleResponse<LiveDollarResponse>(res);
  },

  // Vehicles
  async listVehicles(): Promise<Vehicle[]> {
    const res = await fetch('/api/vehiculos');
    return handleResponse<Vehicle[]>(res);
  },

  async createVehicle(payload: Partial<Vehicle>): Promise<Vehicle> {
    const res = await fetch('/api/vehiculos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<Vehicle>(res);
  },

  async updateVehicle(id: string, payload: Partial<Vehicle>): Promise<Vehicle> {
    const res = await fetch(`/api/vehiculos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<Vehicle>(res);
  },

  async updateStatus(id: string, estado: VehicleStatus, venta?: SaleInfo): Promise<Vehicle> {
    const res = await fetch(`/api/vehiculos/${id}/estado`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado, venta }),
    });
    return handleResponse<Vehicle>(res);
  },

  async deleteVehicle(id: string): Promise<{ ok: boolean; id: string }> {
    const res = await fetch(`/api/vehiculos/${id}`, { method: 'DELETE' });
    return handleResponse<{ ok: boolean; id: string }>(res);
  },

  async uploadPhotos(
    id: string,
    files: File[],
    onProgress?: (done: number, total: number) => void,
    onStepResult?: (updated: Vehicle) => void
  ): Promise<Vehicle> {
    if (!files.length) {
      throw new Error('No se seleccionaron imágenes.');
    }

    let latest: Vehicle | null = null;
    for (let i = 0; i < files.length; i++) {
      onProgress?.(i, files.length);
      const optimized = await compressImageFile(files[i]);
      const formData = new FormData();
      formData.append('fotos', optimized);
      const res = await fetch(`/api/vehiculos/${id}/fotos`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      latest = await handleResponse<Vehicle>(res);
      onStepResult?.(latest);
      onProgress?.(i + 1, files.length);
    }

    return latest as Vehicle;
  },

  async setCoverPhoto(id: string, photoId: string): Promise<Vehicle> {
    const res = await fetch(`/api/vehiculos/${id}/fotos/${photoId}/portada`, {
      method: 'PATCH',
    });
    return handleResponse<Vehicle>(res);
  },

  async deletePhoto(id: string, photoId: string): Promise<Vehicle> {
    const res = await fetch(`/api/vehiculos/${id}/fotos/${photoId}`, {
      method: 'DELETE',
    });
    return handleResponse<Vehicle>(res);
  },

  // Clients
  async listClients(): Promise<Client[]> {
    const res = await fetch('/api/clientes');
    return handleResponse<Client[]>(res);
  },

  async createClient(payload: Partial<Client>): Promise<Client> {
    const res = await fetch('/api/clientes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<Client>(res);
  },

  async updateClient(id: string, payload: Partial<Client>): Promise<Client> {
    const res = await fetch(`/api/clientes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<Client>(res);
  },

  async deleteClient(id: string): Promise<{ ok: boolean; id: string }> {
    const res = await fetch(`/api/clientes/${id}`, { method: 'DELETE' });
    return handleResponse<{ ok: boolean; id: string }>(res);
  },

  // Reservations
  async listReservations(): Promise<Reservation[]> {
    const res = await fetch('/api/reservas');
    return handleResponse<Reservation[]>(res);
  },

  async createReservation(
    payload: Partial<Reservation> & {
      marcarVehiculoReservado?: boolean;
      registrarEnCaja?: boolean;
    }
  ): Promise<Reservation> {
    const res = await fetch('/api/reservas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<Reservation>(res);
  },

  async updateReservation(
    id: string,
    payload: Partial<Reservation> & { sincronizarVehiculo?: boolean }
  ): Promise<Reservation> {
    const res = await fetch(`/api/reservas/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<Reservation>(res);
  },

  async deleteReservation(id: string): Promise<{ ok: boolean; id: string }> {
    const res = await fetch(`/api/reservas/${id}`, { method: 'DELETE' });
    return handleResponse<{ ok: boolean; id: string }>(res);
  },

  // Cashflow (Caja y Gastos)
  async listCashflow(): Promise<CashflowEntry[]> {
    const res = await fetch('/api/caja');
    return handleResponse<CashflowEntry[]>(res);
  },

  async createCashflow(payload: Partial<CashflowEntry>): Promise<CashflowEntry> {
    const res = await fetch('/api/caja', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<CashflowEntry>(res);
  },

  async deleteCashflow(id: string): Promise<{ ok: boolean; id: string }> {
    const res = await fetch(`/api/caja/${id}`, { method: 'DELETE' });
    return handleResponse<{ ok: boolean; id: string }>(res);
  },

  // Agenda / Turnos
  async listAppointments(): Promise<Appointment[]> {
    const res = await fetch('/api/agenda');
    return handleResponse<Appointment[]>(res);
  },

  async createAppointment(payload: Partial<Appointment>): Promise<Appointment> {
    const res = await fetch('/api/agenda', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<Appointment>(res);
  },

  async updateAppointment(id: string, payload: Partial<Appointment>): Promise<Appointment> {
    const res = await fetch(`/api/agenda/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<Appointment>(res);
  },

  async deleteAppointment(id: string): Promise<{ ok: boolean; id: string }> {
    const res = await fetch(`/api/agenda/${id}`, { method: 'DELETE' });
    return handleResponse<{ ok: boolean; id: string }>(res);
  },

  // Emitted Documents
  async listDocuments(): Promise<EmittedDocument[]> {
    const res = await fetch('/api/documentos');
    return handleResponse<EmittedDocument[]>(res);
  },

  async createDocument(payload: Partial<EmittedDocument>): Promise<EmittedDocument> {
    const res = await fetch('/api/documentos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<EmittedDocument>(res);
  },

  async deleteDocument(id: string): Promise<{ ok: boolean; id: string }> {
    const res = await fetch(`/api/documentos/${id}`, { method: 'DELETE' });
    return handleResponse<{ ok: boolean; id: string }>(res);
  },
};
