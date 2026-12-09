const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa7480
//CoC1.70 ARMv7 native decode VM0xa72d0
class AttackReportListMessage extends PiranhaMessage {
  constructor(client, entries = []) {
    super()
    this.id = 24106
    this.client = client
    this.entries = entries
  }

  encode() {
    this.writeInt(this.entries == null ? -1 : this.entries.length) //entryCount
    for (const entry of this.entries || []) {
      this.writeInt(entry.secondsSinceAttack) //secondsSinceAttack
      this.writeString(entry.nativeString0) //nativeString0
      this.writeString(entry.nativeString1) //nativeString1
      this.writeString(entry.nativeString2) //nativeString2
    }
  }

  decode() {
    const count = this.readInt() //entryCount
    if (count < -1 || count > 10000) throw new Error('Invalid list count')
    this.entries = count === -1 ? null : []
    for (let i = 0; i < count; i++) {
      const secondsSinceAttack = this.readInt() //secondsSinceAttack
      const nativeString0 = this.readString() //nativeString0
      const nativeString1 = this.readString() //nativeString1
      const nativeString2 = this.readString() //nativeString2
      this.entries.push({ secondsSinceAttack, nativeString0, nativeString1, nativeString2 })
    }
  }
}

module.exports = AttackReportListMessage
