const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xa0064
class RespondToAllianceJoinRequestMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14321
  }

  decode() {
    this.streamEntryId = this.readInt() //streamEntryId
    this.accepted = this.readByte() //accepted
  }

  encode() {
    this.writeInt(this.streamEntryId) //streamEntryId
    this.writeByte(this.accepted) //accepted
  }
}

module.exports = RespondToAllianceJoinRequestMessage
