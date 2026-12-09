const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9e2c8
class CreateAllianceMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14301
  }

  decode() {
    this.name = this.readString() //name
    this.description = this.readString() //description
    this.badgeDataId = this.readInt() //badgeDataId
    this.type = this.readInt() //type
  }

  encode() {
    this.writeString(this.name) //name
    this.writeString(this.description) //description
    this.writeInt(this.badgeDataId) //badgeDataId
    this.writeInt(this.type) //type
  }
}

module.exports = CreateAllianceMessage
