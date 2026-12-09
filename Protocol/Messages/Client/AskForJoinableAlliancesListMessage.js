const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9df7c
class AskForJoinableAlliancesListMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14303
  }

  decode() {}

  encode() {}
}

module.exports = AskForJoinableAlliancesListMessage
