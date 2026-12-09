const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9e930
class RequestJoinAllianceMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14317
  }

  decode() {
    this.allianceHighId = this.readInt() //allianceHighId
    this.allianceLowId = this.readInt() //allianceLowId
    this.message = this.readString() //message
  }

  encode() {
    this.writeInt(this.allianceHighId) //allianceHighId
    this.writeInt(this.allianceLowId) //allianceLowId
    this.writeString(this.message) //message
  }
}

module.exports = RequestJoinAllianceMessage
