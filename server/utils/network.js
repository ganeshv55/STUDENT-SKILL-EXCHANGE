import os from 'node:os'

/**
 * Return all non-internal IPv4 addresses on the host machine,
 * prioritizing common private LAN subnets (192.168.x.x, 10.x.x.x, 172.16-31.x.x).
 */
export function getLanInterfaces() {
  const interfaces = os.networkInterfaces()
  const results = []

  for (const [name, entries] of Object.entries(interfaces)) {
    for (const entry of entries || []) {
      const isIpv4 = entry.family === 'IPv4' || entry.family === 4
      if (!isIpv4 || entry.internal) continue
      results.push({
        name,
        address: entry.address,
        netmask: entry.netmask,
        isPrivateLan: isPrivateLanIp(entry.address),
      })
    }
  }

  return results.sort((a, b) => Number(b.isPrivateLan) - Number(a.isPrivateLan))
}

export function getLanAddresses() {
  return getLanInterfaces().map((item) => item.address)
}

function isPrivateLanIp(ip) {
  if (ip.startsWith('192.168.') || ip.startsWith('10.')) return true
  const parts = ip.split('.').map(Number)
  return parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31
}

export function isLoopbackIp(ip = '') {
  const clean = String(ip).replace(/^::ffff:/, '')
  return clean === '127.0.0.1' || clean === '::1' || clean === 'localhost'
}
