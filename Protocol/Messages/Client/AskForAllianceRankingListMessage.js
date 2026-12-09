const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xaa624
class AskForAllianceRankingListMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14401
  }

  decode() {}

  encode() {}
}

module.exports = AskForAllianceRankingListMessage
