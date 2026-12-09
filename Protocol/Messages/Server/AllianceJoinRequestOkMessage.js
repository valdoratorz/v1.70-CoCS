const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9d950
class AllianceJoinRequestOkMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24319
    this.client = client
  }

  decode() {}

  encode() {}
}

module.exports = AllianceJoinRequestOkMessage
