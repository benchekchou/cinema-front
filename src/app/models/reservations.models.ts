export interface ReservationRequest {
  nomClient: string;
  placeId: number;
  projectionId: number;
}

export interface ReservationResponse {
  ticketId: number;
  placeId: number;
  projectionId: number;
  nomClient: string;
  prix: number;
  codePayement: number;
  reservee: boolean;
}
