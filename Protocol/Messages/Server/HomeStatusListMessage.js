const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa7e2c
//CoC1.70 ARMv7 native decode VM0xa7d7c
class HomeStatusListMessage extends PiranhaMessage {
  constructor(client, entries = []) {
    super()
    this.id = 24109
    this.client = client
    this.entries = entries
  }

  encode() {
    this.writeInt(this.entries == null ? -1 : this.entries.length) //entryCount
    for (const entry of this.entries || []) {
      this.writeInt(entry.nativeField) //nativeField
      this.writeByte(entry.nativeFlag) //nativeFlag
      this.writeInt(entry.homeHighId) //homeHighId
      this.writeInt(entry.homeLowId) //homeLowId
    }
  }

  decode() {
    const count = this.readInt() //entryCount
    if (count < -1 || count > 10000) throw new Error('Invalid list count')
    this.entries = count === -1 ? null : []
    for (let i = 0; i < count; i++) {
      const nativeField = this.readInt() //nativeField
      const nativeFlag = this.readByte() //nativeFlag
      const homeHighId = this.readInt() //homeHighId
      const homeLowId = this.readInt() //homeLowId
      this.entries.push({ nativeField, nativeFlag, homeHighId, homeLowId })
    }
  }
}

module.exports = HomeStatusListMessage
