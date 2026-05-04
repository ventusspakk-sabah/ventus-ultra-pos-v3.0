export type PrintMode = 'browser' | 'cloud' | 'lan';

export type PrintReceiptInput = {
  receiptId: string;
  mode: PrintMode;
  copies?: number;
  target?: string;
  payload?: any;
};

export type PrintReceiptResult = {
  provider: string;
  jobId: string;
  status: 'queued' | 'printed' | 'failed';
  message?: string;
  raw?: any;
};

export interface PrintProvider {
  readonly name: string;
  printReceipt(input: PrintReceiptInput): Promise<PrintReceiptResult>;
}

