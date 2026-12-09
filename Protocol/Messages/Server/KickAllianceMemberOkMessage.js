const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9e834
class KickAllianceMemberOkMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24307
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

module.exports = KickAllianceMemberOkMessage
