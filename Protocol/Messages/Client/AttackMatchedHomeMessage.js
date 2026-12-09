const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa71d4
class AttackMatchedHomeMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14123
  }

  decode() {}

  encode() {}
}

module.exports = AttackMatchedHomeMessage
