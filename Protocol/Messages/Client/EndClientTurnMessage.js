const PiranhaMessage = require('../../PiranhaMessage')
const CommandFactory = require('../../CommandFactory')
const commands = new CommandFactory()
const serverCommands = new CommandFactory('Server')

class EndClientTurnMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14102
  }

  decode() {
    this.turn = this.readInt() //subTick
    this.checksum = this.readInt() //checksum
    const commandCount = this.readInt() //commandCount
    if (this.turn < 0 || commandCount < 0 || commandCount > 128) {
      throw new Error('Invalid home turn')
    }
    this.commands = []
    for (let i = 0; i < commandCount; i++) {
      const start = this.offset
      const type = this.readInt() //commandType
      this.offset = start
      this.commands.push(type > 0 && type < 500
        ? serverCommands.decode(this)
        : commands.decode(this))
    }
    if (this.offset !== this.buffer.length) throw new Error('Trailing command bytes')
  }
}

module.exports = EndClientTurnMessage
