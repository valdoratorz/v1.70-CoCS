const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9e0b0
class ChangeAllianceMemberRoleOkMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24306
    this.client = client
    this.accountHighId = fields.accountHighId ?? 0
    this.accountLowId = fields.accountLowId ?? 0
    this.role = fields.role ?? 0
  }

  decode() {
    this.accountHighId = this.readInt() //accountHighId
    this.accountLowId = this.readInt() //accountLowId
    this.role = this.readInt() //role
  }

  encode() {
    this.writeInt(this.accountHighId) //accountHighId
    this.writeInt(this.accountLowId) //accountLowId
    this.writeInt(this.role) //role
  }
}

module.exports = ChangeAllianceMemberRoleOkMessage
