import type { PrintProvider } from './printProvider';
import { CloudPrintStubProvider } from './cloudPrint.stub';

export function createPrintProvider(_name?: string): PrintProvider {
  return new CloudPrintStubProvider();
}

