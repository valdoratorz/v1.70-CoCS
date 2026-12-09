const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 decode VM0x9d49c; getters confirm header field semantics
//CoC1.70 ARMv7 native decode VM0x9e478
class JoinableAllianceListMessage extends PiranhaMessage {
  constructor(client, alliances = []) {
    super()
    this.id = 24304
    this.client = client
    this.alliances = alliances
  }

  encode() {
    this.writeInt(this.alliances == null ? -1 : this.alliances.length) //allianceCount
    for (const alliance of this.alliances || []) {
      this.writeInt(alliance.highId ?? 0) //allianceHighId
      this.writeInt(alliance.lowId) //allianceLowId
      this.writeString(alliance.name) //allianceName
      this.writeInt(alliance.badgeDataId) //badgeDataId
      this.writeInt(alliance.type) //allianceType
      this.writeInt(alliance.memberCount) //memberCount
      this.writeInt(alliance.score) //score
    }
  }

  decode() {
    const count = this.readInt() //allianceCount
    if (count < -1 || count > 1000) throw new Error('Invalid alliance list count')
    this.alliances = count === -1 ? null : []
    for (let i = 0; i < count; i++) {
      const highId = this.readInt() //allianceHighId
      const lowId = this.readInt() //allianceLowId
      const name = this.readString() //allianceName
      const badgeDataId = this.readInt() //badgeDataId
      const type = this.readInt() //allianceType
      const memberCount = this.readInt() //memberCount
      const score = this.readInt() //score
      this.alliances.push({ highId, lowId, name, badgeDataId, type, memberCount, score })
    }
  }
}

module.exports = JoinableAllianceListMessage
