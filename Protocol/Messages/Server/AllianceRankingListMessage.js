const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 decode VM0xaab30; order getter0xaab74, score0xaab7c
//CoC1.70 ARMv7 native decode VM0xaa36c
//CoC1.70 ARMv7 native decode VM0xaa414
class AllianceRankingListMessage extends PiranhaMessage {
  constructor(client, entries = []) {
    super()
    this.id = 24401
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
      this.writeInt(entry.badgeDataId) //badgeDataId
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
      entry.badgeDataId = this.readInt() //badgeDataId
      this.entries.push(entry)
    }
  }
}

module.exports = AllianceRankingListMessage
