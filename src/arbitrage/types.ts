export interface Currency {
  currency_code: string;
  currency_name: string;
}

export interface CryptoCurrency {
  currency_code: string;
  currency_name: string;
}

export interface LiveRate {
  base_currency: string;
  quote_currency: string;
  bid: number;
  ask: number;
  mid: number;
}

export interface LiveRatesResponse {
  endpoint: string;
  quotes: LiveRate[];
  requested_time: string;
  timestamp: number;
}

export interface CurrenciesListResponse {
  endpoint: string;
  curavailable_currenciesrencies: Currency[];
  requested_time: string;
  timestamp: number;
}

export interface CryptoListResponse {
  endpoint: string;
  currencies: CryptoCurrency[];
  requested_time: string;
  timestamp: number;
}

export interface ConvertResponse {
  endpoint: string;
  quote: {
    from: string;
    to: string;
    amount: number;
    bid: number;
    ask: number;
    mid: number;
  };
  requested_time: string;
  timestamp: number;
}

export interface ArbitrageOpportunity {
  base_currency: string;
  quote_currency: string;
  theoretical_price: number;
  actual_price: number;
  profit_percentage: number;
  profit_amount: number;
  path: string[];
}

export interface TraderMadeError {
  error: string;
  message: string;
}
