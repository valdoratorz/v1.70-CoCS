const PiranhaMessage = require('../../PiranhaMessage')
const config = require('../../../config.json')

//CoC1.70 ARMv7 native decode VM0xa1a18
class AddableFriendsMessage extends PiranhaMessage {
  constructor(client, entries = []) {
    super()
    this.id = 20107
    this.client = client
    this.entries = entries
  }

  encode() {
    this.writeInt(this.entries == null ? -1 : this.entries.length) //entryCount
    for (const entry of this.entries || []) {
      if (config.clientVariant === 'original-armv7') this.writeInt(entry.version ?? 0) //entryVersion
      this.writeInt(entry.nativeField0) //nativeField0
      this.writeInt(entry.nativeField1) //nativeField1
      this.writeString(entry.nativeString0) //nativeString0
      this.writeInt(entry.nativeField2) //nativeField2
      this.writeString(entry.nativeString1) //nativeString1
      this.writeString(entry.nativeString2) //nativeString2
    }
  }

  decode() {
    const count = this.readInt() //entryCount
    if (count < -1 || count > 10000) throw new Error('Invalid list count')
    this.entries = count === -1 ? null : []
    for (let i = 0; i < count; i++) {
      const version = config.clientVariant === 'original-armv7' ? this.readInt() : null //entryVersion
      const nativeField0 = this.readInt() //nativeField0
      const nativeField1 = this.readInt() //nativeField1
      const nativeString0 = this.readString() //nativeString0
      const nativeField2 = this.readInt() //nativeField2
      const nativeString1 = this.readString() //nativeString1
      const nativeString2 = this.readString() //nativeString2
      this.entries.push({
        version,
        nativeField0,
        nativeField1,
        nativeString0,
        nativeField2,
        nativeString1,
        nativeString2
      })
    }
  }
}

module.exports = AddableFriendsMessage
