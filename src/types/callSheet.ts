export interface Scene {
  id: string;
  sceneNumber: string;
  description: string;
  scheduledTime: string;
}

export interface CastMember {
  id: string;
  name: string;
  character: string;
  callTime: string;
}

export interface CallSheet {
  id: string;
  productionName: string;
  shootDay: string;
  shootDate: string;
  generalCallTime: string;
  location: string;
  address: string;
  notes: string;
  scenes: Scene[];
  cast: CastMember[];
  createdAt: string;
  updatedAt: string;
}
