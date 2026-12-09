const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa88d4
//CoC1.70 ARMv7 native decode VM0xa87f8
class TargetHomeListMessage extends PiranhaMessage {
  constructor(client, entries = []) {
    super()
    this.id = 24105
    this.client = client
    this.entries = entries
  }

  encode() {
    this.writeInt(this.entries == null ? -1 : this.entries.length) //entryCount
    for (const entry of this.entries || []) {
      this.writeInt(entry.nativeField0) //nativeField0
      this.writeInt(entry.nativeField1) //nativeField1
      this.writeInt(entry.nativeField2) //nativeField2
      this.writeInt(entry.homeHighId) //homeHighId
      this.writeInt(entry.homeLowId) //homeLowId
      this.writeString(entry.name) //name
      this.writeInt(entry.nativeField3) //nativeField3
    }
  }

  decode() {
    const count = this.readInt() //entryCount
    if (count < -1 || count > 10000) throw new Error('Invalid list count')
    this.entries = count === -1 ? null : []
    for (let i = 0; i < count; i++) {
      const nativeField0 = this.readInt() //nativeField0
      const nativeField1 = this.readInt() //nativeField1
      const nativeField2 = this.readInt() //nativeField2
      const homeHighId = this.readInt() //homeHighId
      const homeLowId = this.readInt() //homeLowId
      const name = this.readString() //name
      const nativeField3 = this.readInt() //nativeField3
      this.entries.push({ nativeField0, nativeField1, nativeField2, homeHighId, homeLowId, name, nativeField3 })
    }
  }
}

module.exports = TargetHomeListMessage
