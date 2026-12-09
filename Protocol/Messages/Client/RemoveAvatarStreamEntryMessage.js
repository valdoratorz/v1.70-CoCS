const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xa1274
class RemoveAvatarStreamEntryMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14418
  }

  decode() {
    this.streamEntryId = this.readInt() //streamEntryId
  }

  encode() {
    this.writeInt(this.streamEntryId) //streamEntryId
  }
}

module.exports = RemoveAvatarStreamEntryMessage
