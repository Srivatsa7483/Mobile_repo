// Auto-detect the correct IP address for network communication
const { execSync } = require('child_process');
const os = require('os');

function getLocalIP() {
  try {
    // Get network interfaces
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name]) {
        // Skip internal and non-IPv4 addresses
        if (iface.family === 'IPv4' && !iface.internal) {
          // Look for Wi-Fi/ethernet addresses (typically 192.168.x.x)
          if (iface.address.startsWith('192.168.') || 
              iface.address.startsWith('10.') || 
              iface.address.startsWith('172.')) {
            return iface.address;
          }
        }
      }
    }
  } catch (error) {
    console.error('Error getting IP:', error);
  }
  
  // Fallback to localhost if no network IP found
  return '127.0.0.1';
}

const SERVER_IP = getLocalIP();
const SERVER_PORT = 3000;
const BACKEND_PORT = 5000;

console.log(`🌐 Server IP detected: ${SERVER_IP}`);

module.exports = {
  SERVER_IP,
  SERVER_PORT,
  BACKEND_PORT,
  getServerUrl: (path = '') => `http://${SERVER_IP}:${SERVER_PORT}${path}`,
  getBackendUrl: (path = '') => `http://${SERVER_IP}:${BACKEND_PORT}${path}`
};
