const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa24d4
class AskForPlayingFacebookFriendsMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 10513
  }

  decode() {
    const facebookIdsCount = this.readInt() //facebookIdsCount
    if (facebookIdsCount < -1 || facebookIdsCount > 10000)
      throw new Error('Invalid friend list length')
    this.facebookIds = facebookIdsCount === -1 ? null : []
    for (let i = 0; i < facebookIdsCount; i++) {
      this.facebookIds.push(this.readString()) //friendId
    }
  }

  encode() {
    if (
      this.facebookIds != null &&
      (!Array.isArray(this.facebookIds) || this.facebookIds.length > 10000)
    )
      throw new Error('Invalid friend list')
    this.writeInt(this.facebookIds == null ? -1 : this.facebookIds.length) //facebookIdsCount
    for (const friendId of this.facebookIds || []) {
      this.writeString(friendId) //friendId
    }
  }
}

module.exports = AskForPlayingFacebookFriendsMessage
