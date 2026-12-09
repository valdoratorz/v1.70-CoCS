const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9e164
class ChangeAllianceSettingsMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14316
  }

  decode() {
    this.description = this.readString() //description
    this.badgeDataId = this.readInt() //badgeDataId
    this.type = this.readInt() //type
  }

  encode() {
    this.writeString(this.description) //description
    this.writeInt(this.badgeDataId) //badgeDataId
    this.writeInt(this.type) //type
  }
}

module.exports = ChangeAllianceSettingsMessage
