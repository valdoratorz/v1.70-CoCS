const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa2060
class AskForAddableFriendsMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 10503
  }

  decode() {
    const nativeIds0Count = this.readInt() //nativeIds0Count
    if (nativeIds0Count < -1 || nativeIds0Count > 10000)
      throw new Error('Invalid friend list length')
    this.nativeIds0 = nativeIds0Count === -1 ? null : []
    for (let i = 0; i < nativeIds0Count; i++) {
      this.nativeIds0.push(this.readString()) //friendId
    }
    const nativeIds1Count = this.readInt() //nativeIds1Count
    if (nativeIds1Count < -1 || nativeIds1Count > 10000)
      throw new Error('Invalid friend list length')
    this.nativeIds1 = nativeIds1Count === -1 ? null : []
    for (let i = 0; i < nativeIds1Count; i++) {
      this.nativeIds1.push(this.readString()) //friendId
    }
  }

  encode() {
    if (
      this.nativeIds0 != null &&
      (!Array.isArray(this.nativeIds0) || this.nativeIds0.length > 10000)
    )
      throw new Error('Invalid friend list')
    this.writeInt(this.nativeIds0 == null ? -1 : this.nativeIds0.length) //nativeIds0Count
    for (const friendId of this.nativeIds0 || []) {
      this.writeString(friendId) //friendId
    }
    if (
      this.nativeIds1 != null &&
      (!Array.isArray(this.nativeIds1) || this.nativeIds1.length > 10000)
    )
      throw new Error('Invalid friend list')
    this.writeInt(this.nativeIds1 == null ? -1 : this.nativeIds1.length) //nativeIds1Count
    for (const friendId of this.nativeIds1 || []) {
      this.writeString(friendId) //friendId
    }
  }
}

module.exports = AskForAddableFriendsMessage
