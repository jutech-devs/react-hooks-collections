#!/bin/bash

echo "🚀 Building React Hooks Collection..."

# Install dependencies
npm install

# Build the package
npm run build

# Check if build was successful
if [ -d "dist" ] && [ -f "dist/index.js" ] && [ -f "dist/index.d.ts" ]; then
    echo "✅ Build successful!"
    echo "📦 Package ready for publishing"
    
    # Show build output
    echo "📁 Build files:"
    ls -la dist/
    
    # Check TypeScript types
    echo "🔍 TypeScript definitions:"
    head -20 dist/index.d.ts
    
else
    echo "❌ Build failed!"
    exit 1
fi