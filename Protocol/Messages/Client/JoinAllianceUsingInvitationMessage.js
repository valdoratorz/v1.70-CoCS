const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9e71c
class JoinAllianceUsingInvitationMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14323
  }

  decode() {
    this.streamEntryId = this.readInt() //streamEntryId
  }

  encode() {
    this.writeInt(this.streamEntryId) //streamEntryId
  }
}

module.exports = JoinAllianceUsingInvitationMessage
