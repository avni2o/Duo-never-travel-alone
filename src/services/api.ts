import { authFetch, setMemorySessionToken } from '../lib/firebase.ts';
import type {
  AdminOverviewData,
  ComplaintItem,
  DashboardData,
  MyTripsData,
  NotificationItem,
  TripItem,
  UserProfile,
  WalletTransaction,
} from '../types/duo.ts';

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      typeof data['error'] === 'string' ? data['error'] : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  async register(payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }): Promise<{ token: string; user: UserProfile }> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await parseJson<{ token: string; user: UserProfile }>(res);
    setMemorySessionToken(data.token);
    return data;
  },

  async login(payload: {
    email: string;
    password: string;
  }): Promise<{ token: string; user: UserProfile }> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await parseJson<{ token: string; user: UserProfile }>(res);
    setMemorySessionToken(data.token);
    return data;
  },

  async getMe(): Promise<{ user: UserProfile; unreadNotifications: number }> {
    const res = await authFetch('/api/auth/me');
    return parseJson(res);
  },

  async updateProfile(payload: {
    fullName: string;
    phone: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
  }): Promise<{ user: UserProfile }> {
    const res = await authFetch('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return parseJson(res);
  },

  async getDashboard(): Promise<DashboardData> {
    const res = await authFetch('/api/dashboard');
    return parseJson(res);
  },

  async searchTrips(filters: {
    pickup?: string;
    destination?: string;
    vehicleType?: string;
    date?: string;
  }): Promise<{ trips: TripItem[] }> {
    const params = new URLSearchParams();
    if (filters.pickup) params.set('pickup', filters.pickup);
    if (filters.destination) params.set('destination', filters.destination);
    if (filters.vehicleType && filters.vehicleType !== 'All') {
      params.set('vehicleType', filters.vehicleType);
    }
    if (filters.date) params.set('date', filters.date);

    const qs = params.toString();
    const res = await authFetch(`/api/trips${qs ? `?${qs}` : ''}`);
    return parseJson(res);
  },

  async createTrip(payload: {
    pickupLocation: string;
    destination: string;
    intermediateStops: string[];
    travelDate: string;
    departureTime: string;
    vehicleType: 'Bike' | 'Car';
    availableSeats: number;
    estimatedTotalCost: number;
    notes: string;
  }) {
    const res = await authFetch('/api/trips', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return parseJson(res);
  },

  async updateTrip(
    tripId: number,
    payload: {
      pickupLocation: string;
      destination: string;
      intermediateStops: string[];
      travelDate: string;
      departureTime: string;
      totalSeats: number;
      estimatedTotalCost: number;
      notes: string;
    },
  ) {
    const res = await authFetch(`/api/trips/${tripId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return parseJson(res);
  },

  async cancelTrip(tripId: number) {
    const res = await authFetch(`/api/trips/${tripId}/cancel`, { method: 'POST' });
    return parseJson(res);
  },

  async completeTrip(tripId: number) {
    const res = await authFetch(`/api/trips/${tripId}/complete`, { method: 'POST' });
    return parseJson(res);
  },

  async confirmTripCompletion(tripId: number) {
    const res = await authFetch(`/api/trips/${tripId}/confirm-completion`, { method: 'POST' });
    return parseJson(res);
  },

  async sendJoinRequest(tripId: number, payload: { boardingStop: string; message: string }) {
    const res = await authFetch(`/api/trips/${tripId}/join`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return parseJson(res);
  },

  async respondJoinRequest(requestId: number, action: 'accept' | 'reject') {
    const res = await authFetch(`/api/join-requests/${requestId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    return parseJson(res);
  },

  async cancelJoinRequest(requestId: number) {
    const res = await authFetch(`/api/join-requests/${requestId}/cancel`, { method: 'POST' });
    return parseJson(res);
  },

  async getMyTrips(): Promise<MyTripsData> {
    const res = await authFetch('/api/my-trips');
    return parseJson(res);
  },

  async getWallet(): Promise<{ demoWalletBalance: number; transactions: WalletTransaction[] }> {
    const res = await authFetch('/api/wallet');
    return parseJson(res);
  },

  async createDemoTransaction(payload: {
    type: 'credit' | 'debit';
    amount: number;
    description: string;
    tripId?: number | null;
  }): Promise<{ demoWalletBalance: number; transaction: WalletTransaction }> {
    const res = await authFetch('/api/wallet/demo-transaction', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return parseJson(res);
  },

  async getComplaints(): Promise<{ complaints: ComplaintItem[] }> {
    const res = await authFetch('/api/complaints');
    return parseJson(res);
  },

  async createComplaint(payload: {
    category: string;
    subject: string;
    description: string;
    tripId?: number | null;
  }): Promise<{ complaint: ComplaintItem }> {
    const res = await authFetch('/api/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return parseJson(res);
  },

  async getNotifications(): Promise<{ notifications: NotificationItem[] }> {
    const res = await authFetch('/api/notifications');
    return parseJson(res);
  },

  async markAllNotificationsRead() {
    const res = await authFetch('/api/notifications/read-all', { method: 'POST' });
    return parseJson(res);
  },

  async getAdminStatus(): Promise<{ isAdmin: boolean; requiresSetup: boolean }> {
    const res = await authFetch('/api/admin/status');
    return parseJson(res);
  },

  async claimAdmin(passcode: string): Promise<{ user: UserProfile }> {
    const res = await authFetch('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    });
    return parseJson(res);
  },

  async getAdminOverview(): Promise<AdminOverviewData> {
    const res = await authFetch('/api/admin/overview');
    return parseJson(res);
  },

  async adminUpdateUser(userId: number, payload: { role?: string; isSuspended?: boolean }) {
    const res = await authFetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return parseJson(res);
  },

  async adminUpdateTripStatus(tripId: number, status: string) {
    const res = await authFetch(`/api/admin/trips/${tripId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return parseJson(res);
  },

  async adminDeleteTrip(tripId: number) {
    const res = await authFetch(`/api/admin/trips/${tripId}`, { method: 'DELETE' });
    return parseJson(res);
  },

  async adminUpdateComplaint(complaintId: number, payload: { status: string; adminNote: string }) {
    const res = await authFetch(`/api/admin/complaints/${complaintId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return parseJson(res);
  },
};
