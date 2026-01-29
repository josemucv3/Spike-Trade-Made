#!/bin/bash

# Deployment script for AWS Lambda
# This script prepares and packages the arbitrage module for Lambda deployment

set -e

echo "🚀 Starting deployment preparation..."

# Check if required environment variables are set
if [ -z "$TRADERMADE_API_KEY" ]; then
    echo "❌ Error: TRADERMADE_API_KEY environment variable is not set"
    echo "   Please set it with: export TRADERMADE_API_KEY=your_api_key"
    exit 1
fi

echo "✅ Environment variables checked"

# Clean previous builds
echo "🧹 Cleaning previous builds..."
npm run clean

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Run tests
echo "🧪 Running tests..."
npm run test

# Build the project
echo "🔨 Building TypeScript..."
npm run build

# Verify build
if [ ! -d "dist" ]; then
    echo "❌ Build failed - dist directory not found"
    exit 1
fi

echo "✅ Build completed successfully"

# Create deployment package
echo "📦 Creating deployment package..."
npm run deploy

# Verify package
if [ ! -f "arbitrage-lambda.zip" ]; then
    echo "❌ Deployment package creation failed"
    exit 1
fi

echo "✅ Deployment package created: arbitrage-lambda.zip"

# Show package contents
echo "📋 Package contents:"
unzip -l arbitrage-lambda.zip | head -20

echo ""
echo "🎉 Deployment preparation completed!"
echo ""
echo "Next steps:"
echo "1. Upload arbitrage-lambda.zip to AWS Lambda"
echo "2. Set the handler to: dist/handlers/arbitrageHandler.handler"
echo "3. Set environment variable: TRADERMADE_API_KEY=$TRADERMADE_API_KEY"
echo "4. Configure timeout to 30 seconds"
echo "5. Set memory to 256 MB (recommended)"
echo ""
echo "Package size: $(du -h arbitrage-lambda.zip | cut -f1)"
