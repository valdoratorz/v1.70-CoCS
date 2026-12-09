const fs = require('node:fs')
const path = require('node:path')

// NodeBrawl's class registry, loaded synchronously before accepting clients.
class MessageFactory {
  constructor(direction = 'Client') {
    if (!['Client', 'Server'].includes(direction)) throw new Error('Invalid packet direction')
    this.packets = new Map()
    const directory = path.join(__dirname, 'Messages', direction)
    for (const file of fs.readdirSync(directory)) {
      if (!file.endsWith('.js')) continue
      const Packet = require(path.join(directory, file))
      const message = new Packet()
      if (!Number.isInteger(message.id) || message.id <= 0 || message.id > 65535)
        throw new Error(`Invalid packet ID in ${file}`)
      if (this.packets.has(message.id)) throw new Error(`Duplicate packet ID ${message.id}`)
      this.packets.set(message.id, Packet)
    }
  }

  handle(id) {
    return this.packets.get(id)
  }

  getPackets() {
    return [...this.packets.keys()]
  }
}

module.exports = MessageFactory
