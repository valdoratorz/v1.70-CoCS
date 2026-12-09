const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xaa698
class AskForAvatarRankingListMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14403
  }

  decode() {}

  encode() {}
}

module.exports = AskForAvatarRankingListMessage
