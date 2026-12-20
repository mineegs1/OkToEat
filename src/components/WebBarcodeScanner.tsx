export interface WebBarcodeScannerProps {
    active: boolean;
    torchEnabled: boolean;
    onBarcodeScanned: (code: string) => void;
    onReady?: () => void;
    onError?: (message: string) => void;
  }
  
  export function WebBarcodeScanner(props: WebBarcodeScannerProps) {
    void props;
    return null;
  }
  