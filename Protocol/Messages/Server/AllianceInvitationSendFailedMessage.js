const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9d600
class AllianceInvitationSendFailedMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24321
    this.client = client
    this.reason = fields.reason ?? 0
  }

  decode() {
    this.reason = this.readInt() //reason
  }

  encode() {
    this.writeInt(this.reason) //reason
  }
}

module.exports = AllianceInvitationSendFailedMessage
