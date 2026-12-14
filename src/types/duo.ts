export type AppPage =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'explore'
  | 'create'
  | 'my-trips'
  | 'calculator'
  | 'wallet'
  | 'safety'
  | 'admin';

export interface UserProfile {
  id: number;
  uid: string;
  fullName: string;
  email: string;
  role: 'user' | 'admin' | string;
  phone: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  verificationStatus: string;
  demoWalletBalance: number;
  isDemo: boolean;
  isSuspended: boolean;
  createdAt: string;
}

export interface TripItem {
  id: number;
  creatorId: number;
  pickupLocation: string;
  destination: string;
  intermediateStops: string[];
  travelDate: string;
  departureTime: string;
  vehicleType: 'Bike' | 'Car' | string;
  totalSeats: number;
  availableSeats: number;
  estimatedTotalCost: number;
  notes: string;
  status: 'active' | 'completed' | 'cancelled' | string;
  creatorCompleted: boolean;
  isDemo: boolean;
  createdAt: string;
  creatorName: string;
  creatorVerification: string;
  matchType?: 'exact' | 'partial' | 'all';
  estimatedSharePerPerson: number;
  myRequestStatus: string | null;
  isOwner: boolean;
}

export interface IncomingJoinRequest {
  id: number;
  tripId: number;
  passengerId: number;
  boardingStop: string;
  message: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled' | string;
  createdAt: string;
  passengerName: string;
  passengerEmail: string;
  passengerVerification: string;
}

export interface TripParticipantInfo {
  id: number;
  userId: number;
  role: string;
  passengerConfirmedCompletion: boolean;
  confirmedAt: string | null;
  userName: string;
}

export interface CreatedTripDetail {
  id: number;
  creatorId: number;
  pickupLocation: string;
  destination: string;
  intermediateStops: string[];
  travelDate: string;
  departureTime: string;
  vehicleType: 'Bike' | 'Car' | string;
  totalSeats: number;
  availableSeats: number;
  estimatedTotalCost: number;
  notes: string;
  status: 'active' | 'completed' | 'cancelled' | string;
  creatorCompleted: boolean;
  isDemo: boolean;
  createdAt: string;
  incomingRequests: IncomingJoinRequest[];
  passengers: TripParticipantInfo[];
}

export interface JoinedTripDetail {
  participationId: number;
  passengerConfirmedCompletion: boolean;
  confirmedAt: string | null;
  tripId: number;
  pickupLocation: string;
  destination: string;
  intermediateStops: string[];
  travelDate: string;
  departureTime: string;
  vehicleType: string;
  totalSeats: number;
  availableSeats: number;
  estimatedTotalCost: number;
  status: string;
  creatorCompleted: boolean;
  driverName: string;
  driverPhone: string;
}

export interface SentJoinRequestDetail {
  id: number;
  tripId: number;
  boardingStop: string;
  message: string;
  status: string;
  createdAt: string;
  pickupLocation: string;
  destination: string;
  travelDate: string;
  departureTime: string;
  vehicleType: string;
  estimatedTotalCost: number;
  totalSeats: number;
  tripStatus: string;
  driverName: string;
}

export interface MyTripsData {
  createdTrips: CreatedTripDetail[];
  joinedTrips: JoinedTripDetail[];
  sentRequests: SentJoinRequestDetail[];
}

export interface WalletTransaction {
  id: number;
  userId: number;
  tripId: number | null;
  type: 'credit' | 'debit' | string;
  amount: number;
  description: string;
  isDemoOnly: boolean;
  createdAt: string;
}

export interface ComplaintItem {
  id: number;
  reporterId?: number;
  tripId: number | null;
  category: string;
  subject: string;
  description: string;
  status: 'pending' | 'under_review' | 'resolved' | string;
  adminNote: string;
  createdAt: string;
  reporterName?: string;
  reporterEmail?: string;
}

export interface NotificationItem {
  id: number;
  userId: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardData {
  stats: {
    totalTrips: number;
    availableTrips: number;
    myCreatedTrips: number;
    incomingPendingRequests: number;
    joinRequests: number;
    acceptedRequests: number;
  };
  recentActivity: NotificationItem[];
  featuredTrips: Array<{
    id: number;
    pickupLocation: string;
    destination: string;
    travelDate: string;
    departureTime: string;
    vehicleType: string;
    availableSeats: number;
    estimatedTotalCost: number;
    isDemo: boolean;
    creatorName: string;
  }>;
}

export interface AdminOverviewData {
  stats: {
    totalUsers: number;
    totalTrips: number;
    activeTrips: number;
    pendingComplaints: number;
  };
  users: Array<{
    id: number;
    uid: string;
    fullName: string;
    email: string;
    role: string;
    verificationStatus: string;
    isDemo: boolean;
    isSuspended: boolean;
    createdAt: string;
  }>;
  trips: Array<{
    id: number;
    pickupLocation: string;
    destination: string;
    travelDate: string;
    departureTime: string;
    vehicleType: string;
    totalSeats: number;
    availableSeats: number;
    estimatedTotalCost: number;
    status: string;
    isDemo: boolean;
    creatorName: string;
    creatorEmail: string;
  }>;
  complaints: ComplaintItem[];
}
