const PiranhaMessage = require('../../PiranhaMessage')
const Command = require('../../Commands/Server/LogicLeaveAllianceCommand')

//CoC1.70 ARMv7 native decode VM0x9d9c4; implicit command type
class AllianceLeaveOkMessage extends PiranhaMessage {
  constructor(client, command) {
    super()
    this.id = 24305
    this.client = client
    this.command = command
  }

  encode() {
    Command.encode(this, this.command)
  }

  decode() {
    this.command = Command.decode(this)
  }
}

module.exports = AllianceLeaveOkMessage
