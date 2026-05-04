import type { PrintProvider, PrintReceiptInput, PrintReceiptResult } from './printProvider';

export class CloudPrintStubProvider implements PrintProvider {
  readonly name = 'cloud_print_stub';

  async printReceipt(input: PrintReceiptInput): Promise<PrintReceiptResult> {
    return {
      provider: this.name,
      jobId: `PRN-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      status: 'queued',
      message: `Stub print queued for receipt ${input.receiptId} via ${input.mode}`,
      raw: {
        target: input.target || null,
        copies: input.copies || 1
      }
    };
  }
}

