const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xa0800
class AskForAvatarStreamMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14405
  }

  decode() {}

  encode() {}
}

module.exports = AskForAvatarStreamMessage
