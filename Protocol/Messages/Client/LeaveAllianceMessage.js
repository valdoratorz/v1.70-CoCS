const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9e8b0
class LeaveAllianceMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14308
  }

  decode() {}

  encode() {}
}

module.exports = LeaveAllianceMessage
