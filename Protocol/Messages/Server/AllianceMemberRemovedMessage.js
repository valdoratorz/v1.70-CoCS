const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9de70
class AllianceMemberRemovedMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24309
    this.client = client
    this.accountHighId = fields.accountHighId ?? 0
    this.accountLowId = fields.accountLowId ?? 0
  }

  decode() {
    this.accountHighId = this.readInt() //accountHighId
    this.accountLowId = this.readInt() //accountLowId
  }

  encode() {
    this.writeInt(this.accountHighId) //accountHighId
    this.writeInt(this.accountLowId) //accountLowId
  }
}

module.exports = AllianceMemberRemovedMessage
