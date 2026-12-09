const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9defc
class AskForAllianceDataMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14302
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

module.exports = AskForAllianceDataMessage
