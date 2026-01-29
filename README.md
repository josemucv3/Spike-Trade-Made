# Currency/Crypto Arbitrage Module

A TypeScript module for detecting arbitrage opportunities in currency and cryptocurrency markets using the TraderMade API. Designed to run as an AWS Lambda function with support for local development and testing.

## Features

- **Real-time Market Data**: Fetches live currency and crypto rates from TraderMade API
- **Arbitrage Detection**: Identifies triangular arbitrage opportunities across currency pairs
- **AWS Lambda Ready**: Optimized for serverless deployment
- **Comprehensive Testing**: Full test suite with mocked API responses
- **TypeScript Support**: Full type safety and IntelliSense support
- **Error Handling**: Robust error handling for API failures and edge cases

## Prerequisites

- Node.js 18.x or higher
- npm or yarn
- TraderMade API key (sign up at [tradermade.com](https://tradermade.com))

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd spike-trade-made
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env and add your TraderMade API key
```

4. Build the project:
```bash
npm run build
```

## Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
TRADERMADE_API_KEY=your_api_key_here
```

### Arbitrage Configuration

The arbitrage detector can be configured with the following options:

```typescript
interface ArbitrageConfig {
  minProfitPercentage: number;  // Minimum profit percentage (default: 0.1%)
  maxPairsToAnalyze: number;    // Maximum pairs to analyze (default: 50)
}
```

## Usage

### Local Development

```typescript
import { TraderMadeClient, ArbitrageDetector } from './src/arbitrage';

// Initialize client
const client = new TraderMadeClient();

// Initialize arbitrage detector
const detector = new ArbitrageDetector(client, {
  minProfitPercentage: 0.1,
  maxPairsToAnalyze: 50
});

// Detect arbitrage opportunities
const opportunities = await detector.detectArbitrageOpportunities([
  'EURUSD',
  'GBPUSD', 
  'BTCUSD',
  'ETHUSD'
]);

console.log('Arbitrage opportunities:', opportunities);
```

### AWS Lambda

The module includes a Lambda handler that can be deployed to AWS:

```typescript
// Lambda event structure
{
  "pairs": ["EURUSD", "GBPUSD", "BTCUSD"],
  "minProfitPercentage": 0.1,
  "maxPairsToAnalyze": 50
}
```

### API Endpoints

The module provides several key functions:

#### `TraderMadeClient`

- `getCurrenciesList()`: Get list of available fiat currencies
- `getCryptoList()`: Get list of available cryptocurrencies  
- `fetchLiveRates(pairs: string[])`: Get live rates for currency pairs
- `convert(from: string, to: string, amount: number)`: Convert currency amounts
- `validatePairs(pairs: string[])`: Validate if currency pairs are supported

#### `ArbitrageDetector`

- `detectArbitrageOpportunities(pairs: string[])`: Find arbitrage opportunities
- `calculateDirectArbitrage(pair1: string, pair2: string)`: Calculate direct arbitrage
- `updateConfig(config: Partial<ArbitrageConfig>)`: Update configuration

## API Reference

### TraderMade API Integration

The module integrates with the following TraderMade API endpoints:

- **Live Currencies List**: `GET /live_currencies_list`
- **Live Crypto List**: `GET /live_crypto_list`  
- **Live Rates**: `GET /live?currency=pairs`
- **Convert**: `GET /convert?from=XXX&to=YYY&amount=100`

### Response Types

```typescript
interface ArbitrageOpportunity {
  base_currency: string;
  quote_currency: string;
  theoretical_price: number;
  actual_price: number;
  profit_percentage: number;
  profit_amount: number;
  path: string[];
}

interface LiveRate {
  base_currency: string;
  quote_currency: string;
  bid: number;
  ask: number;
  mid: number;
}
```

## Testing

Run the test suite:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm test -- --coverage
```

### Test Structure

- `tests/client.test.ts`: Tests for TraderMade API client
- `tests/arbitrage.test.ts`: Tests for arbitrage detection algorithms
- `tests/handler.test.ts`: Tests for AWS Lambda handler

All tests use mocked API responses to ensure reliability and speed.

## Deployment

### AWS Lambda

1. Build the project:
```bash
npm run build
```

2. Create deployment package:
```bash
npm run deploy
```

3. Upload `arbitrage-lambda.zip` to AWS Lambda

### Lambda Configuration

- **Runtime**: Node.js 18.x
- **Handler**: `dist/handlers/arbitrageHandler.handler`
- **Environment Variables**: `TRADERMADE_API_KEY`
- **Timeout**: 30 seconds
- **Memory**: 256 MB (recommended)

### Lambda Permissions

The Lambda function needs the following permissions:
- Internet access (for API calls)
- CloudWatch Logs (for logging)

## Error Handling

The module includes comprehensive error handling for:

- **API Errors**: 400, 401, 403, 404, 204 status codes
- **Network Errors**: Connection timeouts and failures
- **Validation Errors**: Invalid currency pairs
- **Rate Limiting**: API rate limit handling

All errors are logged with detailed information for debugging.

## Performance Considerations

- **Rate Limiting**: The module respects TraderMade API rate limits
- **Batch Processing**: Multiple pairs are requested in single API calls
- **Caching**: Consider implementing caching for production use
- **Memory Usage**: Optimized for Lambda's memory constraints

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Run the test suite
6. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- Check the [TraderMade API documentation](https://tradermade.com/api-docs)
- Review the test files for usage examples
- Open an issue in the repository

## Changelog

### v1.0.0
- Initial release
- TraderMade API integration
- Arbitrage detection algorithms
- AWS Lambda support
- Comprehensive test suite
