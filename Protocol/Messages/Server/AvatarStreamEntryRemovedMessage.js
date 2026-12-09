const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa0c34
class AvatarStreamEntryRemovedMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24418
    this.client = client
    this.streamEntryId = fields.streamEntryId ?? 0
  }

  decode() {
    this.streamEntryId = this.readInt() //streamEntryId
  }

  encode() {
    this.writeInt(this.streamEntryId) //streamEntryId
  }
}

module.exports = AvatarStreamEntryRemovedMessage
