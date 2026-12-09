const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa66d4
class FacebookAccountUnboundMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24214
    this.client = client
  }

  decode() {}

  encode() {}
}

module.exports = FacebookAccountUnboundMessage
