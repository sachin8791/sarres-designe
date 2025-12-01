/**
 * Test script for Banana API integration
 * Run with: node src/lib/banana-test.js
 */

const { generateVirtualTryOn } = require('./banana.ts');

// Test with dummy base64 images (these would normally come from uploaded files)
async function testBananaAPI() {
  console.log('🧪 Testing Banana API integration...');

  // These are dummy base64 strings - replace with actual image data for real testing
  const dummyModelImage = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  const dummySareeImage = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

  try {
    console.log('API Key configured:', !!process.env.BANANA_API_KEY);
    console.log('Model Key configured:', !!process.env.BANANA_MODEL_KEY);

    if (!process.env.BANANA_API_KEY || !process.env.BANANA_MODEL_KEY) {
      console.log('⚠️  Please set BANANA_API_KEY and BANANA_MODEL_KEY environment variables');
      return;
    }

    const result = await generateVirtualTryOn(dummyModelImage, dummySareeImage);
    console.log('✅ Test successful! Result:', result.substring(0, 50) + '...');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.details) {
      console.error('Error details:', error.details);
    }
  }
}

// Run test if this file is executed directly
if (require.main === module) {
  testBananaAPI();
}

module.exports = { testBananaAPI };
