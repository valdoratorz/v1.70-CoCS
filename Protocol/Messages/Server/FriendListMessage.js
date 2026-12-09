const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa2cd0
class FriendListMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 20105
    this.client = client
    this.nativeField = fields.nativeField ?? 0
    this.friends = fields.friends === undefined ? [] : fields.friends
  }

  encode() {
    this.writeInt(this.nativeField) //nativeField
    this.writeInt(this.friends == null ? -1 : this.friends.length) //friendCount
    for (const friend of this.friends || []) {
      this.writeInt(friend.accountHighId) //accountHighId
      this.writeInt(friend.accountLowId) //accountLowId
      this.writeInt(friend.homeHighId) //homeHighId
      this.writeInt(friend.homeLowId) //homeLowId
      this.writeString(friend.nativeString0) //nativeString0
      this.writeString(friend.nativeString1) //nativeString1
      this.writeString(friend.nativeString2) //nativeString2
      this.writeInt(friend.nativeField0) //nativeField0
      this.writeInt(friend.nativeField1) //nativeField1
      this.writeInt(friend.nativeField2) //nativeField2
      this.writeByte(friend.alliance ? 1 : 0) //hasAlliance
      if (friend.alliance) {
        this.writeInt(friend.alliance.highId) //allianceHighId
        this.writeInt(friend.alliance.lowId) //allianceLowId
        this.writeInt(friend.alliance.badgeDataId) //badgeDataId
        this.writeString(friend.alliance.name) //allianceName
        this.writeInt(friend.alliance.nativeField) //nativeAllianceField
      }
    }
  }

  decode() {
    this.nativeField = this.readInt() //nativeField
    const count = this.readInt() //friendCount
    if (count < -1 || count > 10000) throw new Error('Invalid friend count')
    this.friends = count === -1 ? null : []
    for (let i = 0; i < count; i++) {
      const accountHighId = this.readInt() //accountHighId
      const accountLowId = this.readInt() //accountLowId
      const homeHighId = this.readInt() //homeHighId
      const homeLowId = this.readInt() //homeLowId
      const nativeString0 = this.readString() //nativeString0
      const nativeString1 = this.readString() //nativeString1
      const nativeString2 = this.readString() //nativeString2
      const nativeField0 = this.readInt() //nativeField0
      const nativeField1 = this.readInt() //nativeField1
      const nativeField2 = this.readInt() //nativeField2
      const hasAlliance = this.readByte() //hasAlliance
      let alliance = null
      if (hasAlliance === 1) {
        const highId = this.readInt() //allianceHighId
        const lowId = this.readInt() //allianceLowId
        const badgeDataId = this.readInt() //badgeDataId
        const name = this.readString() //allianceName
        const nativeField = this.readInt() //nativeAllianceField
        alliance = { highId, lowId, badgeDataId, name, nativeField }
      }
      this.friends.push({
        accountHighId,
        accountLowId,
        homeHighId,
        homeLowId,
        nativeString0,
        nativeString1,
        nativeString2,
        nativeField0,
        nativeField1,
        nativeField2,
        alliance
      })
    }
  }
}

module.exports = FriendListMessage
