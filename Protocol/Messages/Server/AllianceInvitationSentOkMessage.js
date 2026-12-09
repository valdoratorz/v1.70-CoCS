const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9d678
class AllianceInvitationSentOkMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24322
    this.client = client
  }

  decode() {}

  encode() {}
}

module.exports = AllianceInvitationSentOkMessage
