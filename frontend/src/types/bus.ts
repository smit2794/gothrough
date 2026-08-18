export interface BusRoute {
  id: string;
  busNumber: string;
  origin: string;
  originCode: string;
  destination: string;
  destinationCode: string;
  departureTime: string;
  departureRelative: string;
  arrivalTime: string;
  duration: string;
  availableKg: number;
  maxWeightKg: number;
  basePrice: number;
  frequency: string;
  operator: string;
  busType: string;
  features: string[];
}

export interface ParcelTracking {
  id: string;
  senderName: string;
  receiverName: string;
  origin: string;
  destination: string;
  busNumber: string;
  carrier: string;
  weightKg: number;
  fare: number;
  status: 'booked' | 'dropped_off' | 'in_transit' | 'arrived_terminal' | 'delivered';
  statusText: string;
  eta: string;
  progressPercent: number;
  timeline: {
    title: string;
    description: string;
    time: string;
    completed: boolean;
    location: string;
  }[];
}

export interface BookingFormData {
  routeId: string;
  busNumber: string;
  origin: string;
  destination: string;
  departureTime: string;
  senderName: string;
  senderPhone: string;
  senderEmail: string;
  receiverName: string;
  receiverPhone: string;
  receiverAddress?: string;
  packageType: string;
  weightKg: number;
  isFragile: boolean;
  insuranceRequired: boolean;
  notes: string;
  calculatedPrice: number;
}
