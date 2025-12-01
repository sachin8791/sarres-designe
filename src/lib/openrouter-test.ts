/**
 * Test script for OpenRouter API integration
 * Run with: npm run test:openrouter
 */

import { generateVirtualTryOn } from './openrouter';

// Test with dummy base64 images (these would normally come from uploaded files)
async function testOpenRouterAPI() {
  console.log('🧪 Testing OpenRouter API integration...');

  // These are dummy base64 strings - replace with actual image data for real testing
  const dummyModelImage = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  const dummySareeImage = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

  try {
    console.log('API Key configured:', !!process.env.OPENROUTER_API_KEY);

    if (!process.env.OPENROUTER_API_KEY) {
      console.log('⚠️  Please set OPENROUTER_API_KEY environment variable');
      console.log('Get your key from: https://openrouter.ai/keys');
      return;
    }

    console.log('🚀 Testing virtual try-on analysis...');
    const result = await generateVirtualTryOn(dummyModelImage, dummySareeImage);
    console.log('✅ Test successful! Generated analysis preview');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.details) {
      console.error('Error details:', error.details);
    }
  }
}

// Run test if this file is executed directly
if (require.main === module) {
  testOpenRouterAPI();
}

export { testOpenRouterAPI };
