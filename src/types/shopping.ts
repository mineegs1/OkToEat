export interface ShoppingItem {
    id: string;
    name: string;
    barcode: string | null;
    checked: boolean;
    updatedAt: string;
  }
  
  export interface ScanHistoryEntry {
    barcode: string;
    scannedAt: string;
  }
  
  export type SyncStatus =
    | 'idle'
    | 'syncing'
    | 'synced'
    | 'unconfigured'
    | 'error';
  