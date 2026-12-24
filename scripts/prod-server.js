// scripts/prod-server.js
// Runs the built HRMS monolith (frontend SPA + backend API) in production mode on port 3005

process.env.NODE_ENV = 'production';
process.env.PORT = process.env.PORT || '3005';

console.log('===============================================================');
console.log('🚀 HRMS Production Mode Active');
console.log(`🌐 Production App URL : http://localhost:${process.env.PORT}`);
console.log(`📡 Backend API URL    : http://localhost:${process.env.PORT}/api/v1`);
console.log('📦 Serving built SPA bundle & API simultaneously on single port');
console.log('===============================================================');

// Launch the compiled server
require('../dist/server/index.js');
