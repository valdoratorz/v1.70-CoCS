const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xa0418
class AvatarNameChangeFailedMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 20205
    this.client = client
    this.reason = fields.reason ?? 0
  }

  encode() {
    this.writeInt(this.reason) //reason
  }

  decode() {
    this.reason = this.readInt() //reason
  }
}

module.exports = AvatarNameChangeFailedMessage
