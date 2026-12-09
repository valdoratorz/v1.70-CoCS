const PiranhaMessage = require('../../PiranhaMessage')
const Command = require('../../Commands/Server/LogicJoinAllianceCommand')

//CoC1.70 ARMv7 native decode VM0x9d774; implicit command type
class AllianceJoinOkMessage extends PiranhaMessage {
  constructor(client, command) {
    super()
    this.id = 24303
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

module.exports = AllianceJoinOkMessage
