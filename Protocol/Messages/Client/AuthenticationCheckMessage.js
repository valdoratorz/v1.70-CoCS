const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9c120
class AuthenticationCheckMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 10112
  }

  decode() {
    if (this.offset !== this.buffer.length) throw new Error('Unexpected authentication check payload')
  }

  encode() {}
}

module.exports = AuthenticationCheckMessage
