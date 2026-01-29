# API Documentation

## TraderMade API Integration

This module integrates with the TraderMade API to provide real-time currency and cryptocurrency data for arbitrage detection.

### Authentication

All API requests require an API key passed as the `api_key` parameter:

```typescript
const client = new TraderMadeClient('your-api-key');
// or
const client = new TraderMadeClient(); // Uses TRADERMADE_API_KEY env var
```

### Endpoints

#### 1. Live Currencies List

**Endpoint**: `GET /live_currencies_list`

**Description**: Returns list of available fiat currencies

**Parameters**:
- `api_key` (required): Your TraderMade API key

**Response**:
```typescript
interface CurrenciesListResponse {
  endpoint: string;
  currencies: Currency[];
  requested_time: string;
  timestamp: number;
}

interface Currency {
  currency_code: string;
  currency_name: string;
}
```

**Usage**:
```typescript
const currencies = await client.getCurrenciesList();
```

#### 2. Live Crypto List

**Endpoint**: `GET /live_crypto_list`

**Description**: Returns list of available cryptocurrencies

**Parameters**:
- `api_key` (required): Your TraderMade API key

**Response**:
```typescript
interface CryptoListResponse {
  endpoint: string;
  currencies: CryptoCurrency[];
  requested_time: string;
  timestamp: number;
}

interface CryptoCurrency {
  currency_code: string;
  currency_name: string;
}
```

**Usage**:
```typescript
const cryptoCurrencies = await client.getCryptoList();
```

#### 3. Live Rates

**Endpoint**: `GET /live`

**Description**: Returns live exchange rates for specified currency pairs

**Parameters**:
- `currency` (required): Comma-separated list of currency pairs (e.g., "EURUSD,GBPUSD")
- `api_key` (required): Your TraderMade API key

**Response**:
```typescript
interface LiveRatesResponse {
  endpoint: string;
  quotes: LiveRate[];
  requested_time: string;
  timestamp: number;
}

interface LiveRate {
  base_currency: string;
  quote_currency: string;
  bid: number;
  ask: number;
  mid: number;
}
```

**Usage**:
```typescript
const rates = await client.fetchLiveRates(['EURUSD', 'GBPUSD']);
```

#### 4. Convert

**Endpoint**: `GET /convert`

**Description**: Converts an amount from one currency to another

**Parameters**:
- `from` (required): Source currency code
- `to` (required): Target currency code
- `amount` (required): Amount to convert
- `api_key` (required): Your TraderMade API key

**Response**:
```typescript
interface ConvertResponse {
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
```

**Usage**:
```typescript
const conversion = await client.convert('EUR', 'USD', 100);
```

## Arbitrage Detection API

### ArbitrageDetector Class

The `ArbitrageDetector` class provides methods for detecting arbitrage opportunities.

#### Constructor

```typescript
constructor(
  client: TraderMadeClient,
  config?: ArbitrageConfig
)
```

**Parameters**:
- `client`: TraderMadeClient instance
- `config`: Optional configuration object

**Configuration**:
```typescript
interface ArbitrageConfig {
  minProfitPercentage: number;  // Minimum profit percentage (default: 0.1)
  maxPairsToAnalyze: number;    // Maximum pairs to analyze (default: 50)
}
```

#### Methods

##### detectArbitrageOpportunities

```typescript
async detectArbitrageOpportunities(pairs: string[]): Promise<ArbitrageOpportunity[]>
```

**Description**: Detects arbitrage opportunities from a list of currency pairs

**Parameters**:
- `pairs`: Array of currency pairs (e.g., ['EURUSD', 'GBPUSD'])

**Returns**: Array of arbitrage opportunities

**Example**:
```typescript
const opportunities = await detector.detectArbitrageOpportunities([
  'EURUSD',
  'GBPUSD',
  'EURGBP'
]);
```

##### calculateDirectArbitrage

```typescript
async calculateDirectArbitrage(pair1: string, pair2: string): Promise<ArbitrageOpportunity | null>
```

**Description**: Calculates direct arbitrage between two currency pairs

**Parameters**:
- `pair1`: First currency pair
- `pair2`: Second currency pair

**Returns**: Arbitrage opportunity or null

**Example**:
```typescript
const opportunity = await detector.calculateDirectArbitrage('EURUSD', 'GBPUSD');
```

##### updateConfig

```typescript
updateConfig(newConfig: Partial<ArbitrageConfig>): void
```

**Description**: Updates the detector configuration

**Parameters**:
- `newConfig`: Partial configuration object

**Example**:
```typescript
detector.updateConfig({
  minProfitPercentage: 0.2,
  maxPairsToAnalyze: 100
});
```

## AWS Lambda Handler

### Handler Function

```typescript
export const handler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult>
```

**Description**: AWS Lambda handler for arbitrage detection

**Event Structure**:
```typescript
interface ArbitrageRequest {
  pairs: string[];
  minProfitPercentage?: number;
  maxPairsToAnalyze?: number;
}
```

**Response Structure**:
```typescript
interface ArbitrageResponse {
  success: boolean;
  opportunities: ArbitrageOpportunity[];
  totalOpportunities: number;
  executionTime: number;
  error?: string;
}
```

**Example Event**:
```json
{
  "pairs": ["EURUSD", "GBPUSD", "BTCUSD"],
  "minProfitPercentage": 0.1,
  "maxPairsToAnalyze": 50
}
```

**Example Response**:
```json
{
  "success": true,
  "opportunities": [
    {
      "base_currency": "EUR",
      "quote_currency": "USD",
      "theoretical_price": 1.0600,
      "actual_price": 1.0500,
      "profit_percentage": 0.95,
      "profit_amount": 0.01,
      "path": ["EURUSD", "GBPUSD", "BTCUSD"]
    }
  ],
  "totalOpportunities": 1,
  "executionTime": 1250
}
```

### Local Handler

```typescript
export async function localHandler(
  pairs: string[],
  options?: {
    minProfitPercentage?: number;
    maxPairsToAnalyze?: number;
  }
): Promise<ArbitrageResponse>
```

**Description**: Local development handler for testing

**Parameters**:
- `pairs`: Array of currency pairs
- `options`: Optional configuration

**Returns**: Arbitrage response object

**Example**:
```typescript
const result = await localHandler(['EURUSD', 'GBPUSD'], {
  minProfitPercentage: 0.1,
  maxPairsToAnalyze: 20
});
```

## Error Handling

### API Errors

The module handles various API error scenarios:

- **400 Bad Request**: Invalid request parameters
- **401 Unauthorized**: Invalid API key
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Endpoint or resource not found
- **204 No Content**: No data available

### Network Errors

- Connection timeouts
- DNS resolution failures
- Network connectivity issues

### Validation Errors

- Invalid currency pairs
- Missing required parameters
- Configuration errors

## Rate Limiting

The TraderMade API has rate limits that the module respects:

- **Free Tier**: 1000 requests per month
- **Paid Tiers**: Higher limits based on subscription

The module implements efficient batching to minimize API calls:

- Multiple pairs requested in single API call
- Validation calls are cached
- Error handling prevents unnecessary retries

## Best Practices

### Performance Optimization

1. **Batch Requests**: Request multiple pairs in single API call
2. **Caching**: Cache currency lists to avoid repeated validation
3. **Error Handling**: Implement proper error handling and retries
4. **Rate Limiting**: Respect API rate limits

### Security

1. **API Key Management**: Store API keys in environment variables
2. **Input Validation**: Validate all input parameters
3. **Error Messages**: Don't expose sensitive information in error messages

### Monitoring

1. **Logging**: Implement comprehensive logging
2. **Metrics**: Track API usage and performance
3. **Alerts**: Set up alerts for errors and rate limits

## Examples

### Basic Usage

```typescript
import { TraderMadeClient, ArbitrageDetector } from './src/arbitrage';

const client = new TraderMadeClient();
const detector = new ArbitrageDetector(client);

const opportunities = await detector.detectArbitrageOpportunities([
  'EURUSD',
  'GBPUSD',
  'BTCUSD'
]);

console.log('Arbitrage opportunities:', opportunities);
```

### Advanced Configuration

```typescript
const detector = new ArbitrageDetector(client, {
  minProfitPercentage: 0.2,
  maxPairsToAnalyze: 100
});

// Update configuration
detector.updateConfig({
  minProfitPercentage: 0.5
});
```

### Error Handling

```typescript
try {
  const opportunities = await detector.detectArbitrageOpportunities(pairs);
  console.log('Success:', opportunities);
} catch (error) {
  console.error('Error:', error.message);
  
  if (error.message.includes('API key')) {
    console.log('Check your TRADERMADE_API_KEY');
  }
}
```
