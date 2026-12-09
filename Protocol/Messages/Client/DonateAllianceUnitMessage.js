const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9f154
class DonateAllianceUnitMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14310
  }

  decode() {
    this.characterDataId = this.readInt() //characterDataId
    this.streamEntryId = this.readInt() //streamEntryId
  }

  encode() {
    this.writeInt(this.characterDataId) //characterDataId
    this.writeInt(this.streamEntryId) //streamEntryId
  }
}

module.exports = DonateAllianceUnitMessage
