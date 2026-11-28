export interface PassengerRecord {
  id: string;
  bookingId: string;
  createdAt: string;
  updatedAt: string;
  name: string | null;
  age: number | null;
  gender: string | null;
  mobile: string | null;
  email: string | null;
  seatNumber: string | null;
  coachNumber: string | null;
  berthType: string | null;
  bookingStatus: string | null;
  currentStatus: string | null;
  cateringOption: string | null;
  passportNumber: string | null;
  passengerType: string | null;
  remarks: string | null;
}
