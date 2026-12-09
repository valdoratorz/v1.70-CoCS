const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9ef3c
class AskForAllianceUnitDonationsMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14309
  }

  decode() {}

  encode() {}
}

module.exports = AskForAllianceUnitDonationsMessage
