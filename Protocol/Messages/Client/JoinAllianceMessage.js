const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9e68c
class JoinAllianceMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14305
  }

  decode() {
    this.allianceHighId = this.readInt() //allianceHighId
    this.allianceLowId = this.readInt() //allianceLowId
  }

  encode() {
    this.writeInt(this.allianceHighId) //allianceHighId
    this.writeInt(this.allianceLowId) //allianceLowId
  }
}

module.exports = JoinAllianceMessage
