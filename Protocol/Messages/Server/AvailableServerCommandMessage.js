const PiranhaMessage = require('../../PiranhaMessage')
const CommandFactory = require('../../CommandFactory')
const commands = new CommandFactory('Server')

//CoC1.70 ARMv7 native decode VM0xa7744
class AvailableServerCommandMessage extends PiranhaMessage {
  constructor(client, command) {
    super()
    this.id = 24111
    this.client = client
    this.command = command
  }

  encode() {
    commands.encode(this, this.command)
  }

  decode() {
    this.command = commands.decode(this)
  }
}

module.exports = AvailableServerCommandMessage
