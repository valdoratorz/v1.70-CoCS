const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9ebe4
class AllianceStreamEntryRemovedMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24318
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

module.exports = AllianceStreamEntryRemovedMessage
