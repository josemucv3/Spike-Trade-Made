import { TraderMadeClient } from '../src/arbitrage/client';
import { ArbitrageDetector } from '../src/arbitrage/arbitrage';

// Mock fetch globally
global.fetch = jest.fn();

describe('Simple Integration Tests', () => {
  let client: TraderMadeClient;
  let detector: ArbitrageDetector;

  beforeEach(() => {
    // Mock fetch to return successful responses
    (global.fetch as jest.Mock).mockImplementation(() =>
      Promise.resolve({
        status: 200,
        json: () => Promise.resolve({
          endpoint: 'test',
          currencies: [
            { currency_code: 'USD', currency_name: 'US Dollar' },
            { currency_code: 'EUR', currency_name: 'Euro' },
            { currency_code: 'GBP', currency_name: 'British Pound' },
            { currency_code: 'BTC', currency_name: 'Bitcoin' }
          ],
          quotes: [
            {
              base_currency: 'EUR',
              quote_currency: 'USD',
              bid: 1.0500,
              ask: 1.0505,
              mid: 1.05025
            },
            {
              base_currency: 'GBP',
              quote_currency: 'USD',
              bid: 1.2000,
              ask: 1.2005,
              mid: 1.20025
            }
          ],
          requested_time: '2023-01-01T00:00:00.000Z',
          timestamp: 1672531200
        })
      })
    );

    client = new TraderMadeClient('test-api-key');
    detector = new ArbitrageDetector(client, {
      minProfitPercentage: 0.1,
      maxPairsToAnalyze: 10
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create client and detector successfully', () => {
    expect(client).toBeInstanceOf(TraderMadeClient);
    expect(detector).toBeInstanceOf(ArbitrageDetector);
  });

  it('should handle empty pairs array', async () => {
    const opportunities = await detector.detectArbitrageOpportunities([]);
    expect(Array.isArray(opportunities)).toBe(true);
    expect(opportunities.length).toBe(0);
  });

  it('should validate pairs correctly', async () => {
    const validation = await client.validatePairs(['EURUSD', 'GBPUSD', 'INVALID']);
    expect(validation.valid).toContain('EURUSD');
    expect(validation.valid).toContain('GBPUSD');
    expect(validation.invalid).toContain('INVALID');
  });

  it('should fetch live rates', async () => {
    const rates = await client.fetchLiveRates(['EURUSD', 'GBPUSD']);
    expect(rates).toBeInstanceOf(Map);
    expect(rates.size).toBeGreaterThan(0);
  });

  it('should get currencies list', async () => {
    const currencies = await client.getCurrenciesList();
    expect(Array.isArray(currencies)).toBe(true);
    expect(currencies.length).toBeGreaterThan(0);
  });

  it('should get crypto list', async () => {
    const crypto = await client.getCryptoList();
    expect(Array.isArray(crypto)).toBe(true);
    expect(crypto.length).toBeGreaterThan(0);
  });
});
