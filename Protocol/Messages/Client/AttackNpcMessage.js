const PiranhaMessage = require('../../PiranhaMessage')

class AttackNpcMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14134
  }

  decode() {
    this.npcDataId = this.readInt() //npcDataId
    if (this.offset !== this.buffer.length) throw new Error('Trailing NPC attack bytes')
  }
}

module.exports = AttackNpcMessage
