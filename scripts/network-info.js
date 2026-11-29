import { CLIENT_PORT, DB_PATH, HOST, PORT } from '../server/config/env.js'
import { getLanInterfaces } from '../server/utils/network.js'

const interfaces = getLanInterfaces()

console.log('')
console.log('Student Skill Exchange — Network & Host Summary')
console.log('------------------------------------------------------------')
console.log(`Bind Address          : ${HOST}`)
console.log(`Production Server Port: ${PORT}`)
console.log(`Dev Vite Port         : ${CLIENT_PORT}`)
console.log(`SQLite Database Path  : ${DB_PATH}`)
console.log('')
console.log('Access URLs (Production: npm run build && npm start):')
console.log(`  Localhost : http://127.0.0.1:${PORT}`)
if (interfaces.length) {
  interfaces.forEach((iface) => {
    console.log(`  LAN (${iface.name}): http://${iface.address}:${PORT} [netmask ${iface.netmask}]`)
  })
} else {
  console.log('  LAN       : No active non-internal IPv4 interface detected.')
}
console.log('')
console.log('Access URLs (Development: npm run dev):')
console.log(`  Localhost : http://127.0.0.1:${CLIENT_PORT}`)
interfaces.forEach((iface) => {
  console.log(`  LAN (${iface.name}): http://${iface.address}:${CLIENT_PORT}`)
})
console.log('')
console.log('Windows Firewall Rule (run in elevated PowerShell if phones cannot connect):')
console.log(`  New-NetFirewallRule -DisplayName "Student Skill Exchange (${PORT})" -Direction Inbound -Protocol TCP -LocalPort ${PORT} -Action Allow`)
console.log('')
