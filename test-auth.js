const { authOptions } = require('./src/lib/auth.ts');

console.log('Testing NextAuth configuration...');

if (authOptions.secret) {
  console.log('✅ NEXTAUTH_SECRET is configured');
} else {
  console.log('❌ NEXTAUTH_SECRET is missing');
}

if (authOptions.providers && authOptions.providers.length > 0) {
  console.log('✅ Auth providers are configured');
} else {
  console.log('❌ No auth providers configured');
}

if (authOptions.adapter) {
  console.log('✅ Prisma adapter is configured');
} else {
  console.log('❌ Prisma adapter is missing');
}

if (authOptions.session?.strategy === 'jwt') {
  console.log('✅ JWT session strategy is configured');
} else {
  console.log('❌ JWT session strategy is not configured');
}

console.log('NextAuth configuration test completed.');
