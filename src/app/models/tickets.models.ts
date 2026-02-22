export interface TicketDTO {
  id?: number;
  nomClient?: string;
  prix: number;
  codePayement: number;
  reservee: boolean;
  placeId: number;
  projectionId: number;
}
