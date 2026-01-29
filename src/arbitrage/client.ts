import {
  Currency,
  CryptoCurrency,
  LiveRate,
  LiveRatesResponse,
  CurrenciesListResponse,
  CryptoListResponse,
  ConvertResponse
} from './types';

export class TraderMadeClient {
  private readonly baseUrl: string = 'https://marketdata.tradermade.com/api/v1';
  private readonly apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.TRADERMADE_API_KEY || '';
    if (!this.apiKey) {
      throw new Error('TRADERMADE_API_KEY is required');
    }
  }

  /**
   * Get list of available currencies
   */
  async getCurrenciesList(): Promise<any> {
    try {
      const url = new URL(`${this.baseUrl}/live_currencies_list`);
      url.searchParams.set('api_key', this.apiKey);

      const response = await fetch(url.toString());

      console.log(await response.json(), 'currencies list');
      const data = await response.json();
      return data;
    } catch (error: any) {
      throw error;
    }
  }

  /**
   * Get list of available cryptocurrencies
   */
  async getCryptoList(): Promise<any> {
    try {
      const url = new URL(`${this.baseUrl}/live_crypto_list`);
      url.searchParams.set('api_key', this.apiKey);

      const response = await fetch(url.toString());

      console.log(await response.json(), 'crypto list');
      const data = await response.json();
      return data;
    } catch (error: any) {
      throw error;
    }
  }

  /**
   * Get live rates for specified currency pairs
   */
  async fetchLiveRates(pairs: string[]): Promise<Map<string, LiveRate>> {
    try {
      const pairsString = pairs.join(',');
      const url = new URL(`${this.baseUrl}/live`);
      url.searchParams.set('currency', pairsString);
      url.searchParams.set('api_key', this.apiKey);

      const response = await fetch(url.toString());

      if (response.status === 200) {
        const data = await response.json() as LiveRatesResponse;
        console.log(data, 'live rates');
        const ratesMap = new Map<string, LiveRate>();
        data.quotes.forEach(quote => {
          const pairKey = `${quote.base_currency}${quote.quote_currency}`;
          ratesMap.set(pairKey, quote);
        });
        return ratesMap;
      }
      
      // Handle non-200 status codes
      const errorData = await response.json().catch(() => ({}));
      const error = { status: response.status, data: errorData };
      this.handleApiError(error);
      throw error;
    } catch (error: any) {
      if (error.status) {
        // Already handled above
        throw error;
      }
      this.handleApiError(error);
      throw error;
    }
  }

  /**
   * Convert amount from one currency to another
   */
  async convert(from: string, to: string, amount: number): Promise<ConvertResponse> {
    try {
      const url = new URL(`${this.baseUrl}/convert`);
      url.searchParams.set('from', from);
      url.searchParams.set('to', to);
      url.searchParams.set('amount', amount.toString());
      url.searchParams.set('api_key', this.apiKey);

      const response = await fetch(url.toString());

      if (response.status === 200) {
        const data = await response.json() as ConvertResponse;
        return data;
      }
      
      // Handle non-200 status codes
      const errorData = await response.json().catch(() => ({}));
      const error = { status: response.status, data: errorData };
      this.handleApiError(error);
      throw error;
    } catch (error: any) {
      if (error.status) {
        // Already handled above
        throw error;
      }
      this.handleApiError(error);
      throw error;
    }
  }

  /**
   * Get all available currencies (both fiat and crypto)
   */
  async getAllCurrencies(): Promise<{ fiat: Currency[]; crypto: CryptoCurrency[] }> {
    try {
      const [fiat, crypto] = await Promise.all([
        this.getCurrenciesList(),
        this.getCryptoList()
      ]);
      console.log(fiat, crypto);

      return { fiat, crypto };
    } catch (error: any) {
      this.handleApiError(error);
      throw error;
    }
  }

  /**
   * Validate if currency pairs are supported
   */
  async validatePairs(pairs: string[]): Promise<{ valid: string[]; invalid: string[] }> {
    try {
      const { fiat, crypto } = await this.getAllCurrencies();
      const allCurrencies = new Set([
        ...fiat.map(c => c.currency_code),
        ...crypto.map(c => c.currency_code)
      ]);

      const valid: string[] = [];
      const invalid: string[] = [];

      pairs.forEach(pair => {
        if (pair.length === 6) {
          const base = pair.substring(0, 3);
          const quote = pair.substring(3, 6);
          
          if (allCurrencies.has(base) && allCurrencies.has(quote)) {
            valid.push(pair);
          } else {
            invalid.push(pair);
          }
        } else {
          invalid.push(pair);
        }
      });

      return { valid, invalid };
    } catch (error: any) {
      this.handleApiError(error);
      throw error;
    }
  }

  /**
   * Handle API errors according to TraderMade documentation
   */
  private handleApiError(error: any): void {
    // For fetch errors, we need to check if it's a response error or network error
    if (error.status) {
      // This is a response error from fetch
      const status = error.status;
      const data = error.data || {};

      switch (status) {
        case 400:
          console.error('Bad Request (400):', data);
          throw new Error(`Bad Request: ${data.message || 'Invalid request parameters'}`);
        case 401:
          console.error('Unauthorized (401):', data);
          throw new Error('Unauthorized: Invalid API key');
        case 403:
          console.error('Forbidden (403):', data);
          throw new Error('Forbidden: API key does not have permission for this endpoint');
        case 404:
          console.error('Not Found (404):', data);
          throw new Error('Not Found: Endpoint or resource not found');
        case 204:
          console.error('No Content (204):', data);
          throw new Error('No Content: No data available for the requested parameters');
        default:
          console.error(`API Error (${status}):`, data);
          throw new Error(`API Error: ${data.message || 'Unknown error occurred'}`);
      }
    } else {
      // This is a network or other error
      console.error('Network Error:', error.message);
      throw new Error(`Network Error: ${error.message}`);
    }
  }
}