const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9ea78
class SendAllianceInvitationMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14322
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

module.exports = SendAllianceInvitationMessage
