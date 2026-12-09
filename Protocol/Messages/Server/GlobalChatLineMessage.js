const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa6c90; setters confirm message/name/level
class GlobalChatLineMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24715
    this.client = client
    this.message = fields.message
    this.name = fields.name
    this.level = fields.level
    this.accountHighId = fields.accountHighId
    this.accountLowId = fields.accountLowId
    this.homeHighId = fields.homeHighId
    this.homeLowId = fields.homeLowId
    this.alliance = fields.alliance
  }

  encode() {
    this.writeString(this.message) //message
    this.writeString(this.name) //avatarName
    this.writeInt(this.level) //avatarExpLevel
    this.writeInt(this.accountHighId ?? 0) //accountHighId
    this.writeInt(this.accountLowId) //accountLowId
    this.writeInt(this.homeHighId ?? 0) //homeHighId
    this.writeInt(this.homeLowId ?? this.accountLowId) //homeLowId
    this.writeByte(this.alliance ? 1 : 0) //hasAlliance
    if (this.alliance) {
      this.writeInt(this.alliance.highId) //allianceHighId
      this.writeInt(this.alliance.lowId) //allianceLowId
      this.writeString(this.alliance.name) //allianceName
      this.writeInt(this.alliance.badgeDataId) //badgeDataId
    }
  }

  decode() {
    this.message = this.readString() //message
    this.name = this.readString() //avatarName
    this.level = this.readInt() //avatarExpLevel
    this.accountHighId = this.readInt() //accountHighId
    this.accountLowId = this.readInt() //accountLowId
    this.homeHighId = this.readInt() //homeHighId
    this.homeLowId = this.readInt() //homeLowId
    const hasAlliance = this.readByte() //hasAlliance
    this.alliance = null
    if (hasAlliance === 1) {
      const highId = this.readInt() //allianceHighId
      const lowId = this.readInt() //allianceLowId
      const name = this.readString() //allianceName
      const badgeDataId = this.readInt() //badgeDataId
      this.alliance = { highId, lowId, name, badgeDataId }
    }
  }
}

module.exports = GlobalChatLineMessage
