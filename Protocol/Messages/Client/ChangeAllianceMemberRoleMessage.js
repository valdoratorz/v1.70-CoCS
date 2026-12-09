const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9dffc
class ChangeAllianceMemberRoleMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14306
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

module.exports = ChangeAllianceMemberRoleMessage
