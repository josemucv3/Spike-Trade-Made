import { TraderMadeClient } from '../src/arbitrage/client';

// Mock fetch globally
global.fetch = jest.fn();

describe('TraderMadeClient', () => {
  let client: TraderMadeClient;
  const baseUrl = 'https://marketdata.tradermade.com/api/v1';
  const apiKey = 'test-api-key';

  beforeEach(() => {
    client = new TraderMadeClient(apiKey);
    (global.fetch as jest.Mock).mockClear();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getCurrenciesList', () => {
    it('should return list of currencies', async () => {
      const mockResponse = {
        endpoint: 'live_currencies_list',
        currencies: [
          { currency_code: 'USD', currency_name: 'US Dollar' },
          { currency_code: 'EUR', currency_name: 'Euro' },
          { currency_code: 'GBP', currency_name: 'British Pound' }
        ],
        requested_time: '2023-01-01T00:00:00.000Z',
        timestamp: 1672531200
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: () => Promise.resolve(mockResponse)
      });

      const result = await client.getCurrenciesList();

      expect(result).toEqual(mockResponse.currencies);
      expect(global.fetch).toHaveBeenCalledWith(
        `${baseUrl}/live_currencies_list?api_key=${apiKey}`
      );
    });

    it('should handle API errors', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 401,
        json: () => Promise.resolve({ error: 'Unauthorized', message: 'Invalid API key' })
      });

      await expect(client.getCurrenciesList()).rejects.toThrow('Unauthorized: Invalid API key');
    });
  });

  describe('getCryptoList', () => {
    it('should return list of cryptocurrencies', async () => {
      const mockResponse = {
        endpoint: 'live_crypto_list',
        currencies: [
          { currency_code: 'BTC', currency_name: 'Bitcoin' },
          { currency_code: 'ETH', currency_name: 'Ethereum' },
          { currency_code: 'USDT', currency_name: 'Tether' }
        ],
        requested_time: '2023-01-01T00:00:00.000Z',
        timestamp: 1672531200
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: () => Promise.resolve(mockResponse)
      });

      const result = await client.getCryptoList();

      expect(result).toEqual(mockResponse.currencies);
      expect(global.fetch).toHaveBeenCalledWith(
        `${baseUrl}/live_crypto_list?api_key=${apiKey}`
      );
    });
  });

  describe('fetchLiveRates', () => {
    it('should return live rates for currency pairs', async () => {
      const mockResponse = {
        endpoint: 'live',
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
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: () => Promise.resolve(mockResponse)
      });

      const result = await client.fetchLiveRates(['EURUSD', 'GBPUSD']);

      expect(result.size).toBe(2);
      expect(result.get('EURUSD')).toEqual(mockResponse.quotes[0]);
      expect(result.get('GBPUSD')).toEqual(mockResponse.quotes[1]);
      expect(global.fetch).toHaveBeenCalledWith(
        `${baseUrl}/live?currency=EURUSD%2CGBPUSD&api_key=${apiKey}`
      );
    });

    it('should handle empty pairs array', async () => {
      const mockResponse = {
        endpoint: 'live',
        quotes: [],
        requested_time: '2023-01-01T00:00:00.000Z',
        timestamp: 1672531200
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: () => Promise.resolve(mockResponse)
      });

      const result = await client.fetchLiveRates([]);

      expect(result.size).toBe(0);
    });
  });

  describe('convert', () => {
    it('should convert currency amounts', async () => {
      const mockResponse = {
        endpoint: 'convert',
        quote: {
          from: 'EUR',
          to: 'USD',
          amount: 100,
          bid: 1.0500,
          ask: 1.0505,
          mid: 1.05025
        },
        requested_time: '2023-01-01T00:00:00.000Z',
        timestamp: 1672531200
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 200,
        json: () => Promise.resolve(mockResponse)
      });

      const result = await client.convert('EUR', 'USD', 100);

      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        `${baseUrl}/convert?from=EUR&to=USD&amount=100&api_key=${apiKey}`
      );
    });
  });

  describe('validatePairs', () => {
    it('should validate currency pairs', async () => {
      const currenciesResponse = {
        endpoint: 'live_currencies_list',
        currencies: [
          { currency_code: 'USD', currency_name: 'US Dollar' },
          { currency_code: 'EUR', currency_name: 'Euro' }
        ],
        requested_time: '2023-01-01T00:00:00.000Z',
        timestamp: 1672531200
      };

      const cryptoResponse = {
        endpoint: 'live_crypto_list',
        currencies: [
          { currency_code: 'BTC', currency_name: 'Bitcoin' }
        ],
        requested_time: '2023-01-01T00:00:00.000Z',
        timestamp: 1672531200
      };

      (global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          status: 200,
          json: () => Promise.resolve(currenciesResponse)
        })
        .mockResolvedValueOnce({
          status: 200,
          json: () => Promise.resolve(cryptoResponse)
        });

      const result = await client.validatePairs(['EURUSD', 'BTCUSD', 'INVALID']);

      expect(result.valid).toEqual(['EURUSD', 'BTCUSD']);
      expect(result.invalid).toEqual(['INVALID']);
    });
  });

  describe('error handling', () => {
    it('should handle 400 Bad Request', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 400,
        json: () => Promise.resolve({ error: 'Bad Request', message: 'Invalid currency pair' })
      });

      await expect(client.fetchLiveRates(['INVALID'])).rejects.toThrow('Bad Request: Invalid currency pair');
    });

    it('should handle 401 Unauthorized', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 401,
        json: () => Promise.resolve({ error: 'Unauthorized', message: 'Invalid API key' })
      });

      await expect(client.fetchLiveRates(['EURUSD'])).rejects.toThrow('Unauthorized: Invalid API key');
    });

    it('should handle 403 Forbidden', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 403,
        json: () => Promise.resolve({ error: 'Forbidden', message: 'Insufficient permissions' })
      });

      await expect(client.fetchLiveRates(['EURUSD'])).rejects.toThrow('Forbidden: API key does not have permission for this endpoint');
    });

    it('should handle 204 No Content', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        status: 204,
        json: () => Promise.resolve({})
      });

      await expect(client.fetchLiveRates(['EURUSD'])).rejects.toThrow('No Content: No data available for the requested parameters');
    });

    it('should handle network errors', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network Error'));

      await expect(client.fetchLiveRates(['EURUSD'])).rejects.toThrow('Network Error: Network Error');
    });
  });
});