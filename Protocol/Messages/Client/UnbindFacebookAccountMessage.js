const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa34c4
class UnbindFacebookAccountMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14211
  }

  decode() {}

  encode() {}
}

module.exports = UnbindFacebookAccountMessage
