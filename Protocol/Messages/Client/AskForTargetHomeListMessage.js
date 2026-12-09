const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa7000
class AskForTargetHomeListMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14104
  }

  decode() {}

  encode() {}
}

module.exports = AskForTargetHomeListMessage
