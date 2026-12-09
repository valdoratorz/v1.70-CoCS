const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 decode VM0xaab30; order getter0xaab74, score0xaab7c
//CoC1.70 ARMv7 native decode VM0xaa760
//CoC1.70 ARMv7 native decode VM0xaa900
class AvatarRankingListMessage extends PiranhaMessage {
  constructor(client, entries = []) {
    super()
    this.id = 24403
    this.client = client
    this.entries = entries
  }

  encode() {
    this.writeInt(this.entries == null ? -1 : this.entries.length) //entryCount
    for (const entry of this.entries || []) {
      this.writeInt(entry.highId ?? 0) //entryHighId
      this.writeInt(entry.lowId) //entryLowId
      this.writeString(entry.name) //name
      this.writeInt(entry.order) //order
      this.writeInt(entry.score) //score
      this.writeInt(entry.level) //expLevel
      this.writeInt(entry.home.highId) //homeHighId
      this.writeInt(entry.home.lowId) //homeLowId
      this.writeByte(entry.alliance ? 1 : 0) //hasAlliance
      if (entry.alliance) {
        this.writeInt(entry.alliance.highId) //allianceHighId
        this.writeInt(entry.alliance.lowId) //allianceLowId
        this.writeString(entry.alliance.name) //allianceName
        this.writeInt(entry.alliance.badgeDataId) //badgeDataId
      }
    }
  }

  decode() {
    const count = this.readInt() //entryCount
    if (count < -1 || count > 10000) throw new Error('Invalid list count')
    this.entries = count === -1 ? null : []
    for (let i = 0; i < count; i++) {
      const highId = this.readInt() //entryHighId
      const lowId = this.readInt() //entryLowId
      const name = this.readString() //name
      const order = this.readInt() //order
      const score = this.readInt() //score
      const entry = { highId, lowId, name, order, score }
      entry.level = this.readInt() //expLevel
      const homeHighId = this.readInt() //homeHighId
      const homeLowId = this.readInt() //homeLowId
      entry.home = { highId: homeHighId, lowId: homeLowId }
      const hasAlliance = this.readByte() //hasAlliance
      entry.alliance = null
      if (hasAlliance === 1) {
        const highId = this.readInt() //allianceHighId
        const lowId = this.readInt() //allianceLowId
        const name = this.readString() //allianceName
        const badgeDataId = this.readInt() //badgeDataId
        entry.alliance = { highId, lowId, name, badgeDataId }
      }
      this.entries.push(entry)
    }
  }
}

module.exports = AvatarRankingListMessage
