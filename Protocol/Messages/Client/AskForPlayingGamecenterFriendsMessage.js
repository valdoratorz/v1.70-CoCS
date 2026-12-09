const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa279c
class AskForPlayingGamecenterFriendsMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 10512
  }

  decode() {
    const gamecenterIdsCount = this.readInt() //gamecenterIdsCount
    if (gamecenterIdsCount < -1 || gamecenterIdsCount > 10000)
      throw new Error('Invalid friend list length')
    this.gamecenterIds = gamecenterIdsCount === -1 ? null : []
    for (let i = 0; i < gamecenterIdsCount; i++) {
      this.gamecenterIds.push(this.readString()) //friendId
    }
  }

  encode() {
    if (
      this.gamecenterIds != null &&
      (!Array.isArray(this.gamecenterIds) || this.gamecenterIds.length > 10000)
    )
      throw new Error('Invalid friend list')
    this.writeInt(this.gamecenterIds == null ? -1 : this.gamecenterIds.length) //gamecenterIdsCount
    for (const friendId of this.gamecenterIds || []) {
      this.writeString(friendId) //friendId
    }
  }
}

module.exports = AskForPlayingGamecenterFriendsMessage
