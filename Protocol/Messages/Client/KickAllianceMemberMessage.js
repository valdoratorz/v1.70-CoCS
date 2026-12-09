const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9e7a4
class KickAllianceMemberMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14307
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

module.exports = KickAllianceMemberMessage
