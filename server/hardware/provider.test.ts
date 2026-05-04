import { describe, expect, it } from 'vitest';
import { createPrintProvider } from './providerFactory';

describe('print provider factory', () => {
  it('應回傳可用的 stub print provider', async () => {
    const provider = createPrintProvider();
    const job = await provider.printReceipt({ receiptId: 'r1', mode: 'cloud', copies: 1 });
    expect(job.provider).toBe('cloud_print_stub');
    expect(job.status).toBe('queued');
  });
});

